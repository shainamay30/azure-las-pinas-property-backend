import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AgentViewingPatchDto, PageDto, SeekerViewingPatchDto, ViewingDto } from './dto';
import { Property, PropertyStatus, Role, User, Viewing, ViewingStatus } from './entities';

function futureDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.getTime() <= Date.now()) {
    throw new BadRequestException('Viewing time must be in the future.');
  }
  return date;
}

function viewingDetails({ viewingId, propertyId, scheduledAt, requestedAt, status }: Viewing) {
  return { viewingId, propertyId, scheduledAt, requestedAt, status };
}

@Injectable()
export class ViewingsService {
  constructor(@InjectRepository(Viewing) private readonly viewings: Repository<Viewing>, private readonly database: DataSource) {}

  async list(user: User, { page, limit }: PageDto) {
    const where = user.userRole === Role.Agent ? { property: { agent: { userId: user.userId } } } : { userId: user.userId };
    const viewings = await this.viewings.find({ where, order: { scheduledAt: 'ASC', viewingId: 'ASC' }, skip: (page - 1) * limit, take: limit });
    return viewings.map(viewingDetails);
  }

  create(user: User, dto: ViewingDto) {
    const scheduledAt = futureDate(dto.scheduledAt);
    return this.database.transaction(async manager => {
      const property = await manager.findOne(Property, { where: { propertyId: dto.propertyId }, lock: { mode: 'pessimistic_write' } });
      if (!property || property.propertyStatus === PropertyStatus.Archived) throw new NotFoundException('Property not found.');
      if (property.propertyStatus !== PropertyStatus.Available) throw new ConflictException('Property is unavailable for viewings.');
      const viewing = await manager.save(Viewing, manager.create(Viewing, { userId: user.userId, propertyId: dto.propertyId, scheduledAt }));
      return viewingDetails(viewing);
    });
  }

  requestChange(user: User, viewingId: number, dto: SeekerViewingPatchDto) {
    return this.change(user, viewingId, viewing => {
      viewing.status = dto.action === 'cancel' ? ViewingStatus.CancellationRequested : ViewingStatus.RescheduleRequested;
      viewing.requestedAt = dto.action === 'reschedule' ? futureDate(dto.scheduledAt!) : null;
    });
  }

  respond(user: User, viewingId: number, dto: AgentViewingPatchDto) {
    return this.change(user, viewingId, viewing => {
      switch (dto.action) {
        case 'cancel':
          viewing.status = ViewingStatus.Cancelled;
          break;
        case 'complete':
          if (viewing.status !== ViewingStatus.Confirmed || viewing.scheduledAt.getTime() > Date.now()) {
            throw new ConflictException('Only a confirmed viewing whose scheduled time has arrived can be completed.');
          }
          viewing.status = ViewingStatus.Completed;
          break;
        case 'confirm':
        case 'reschedule': {
          const date = dto.action === 'reschedule' ? dto.scheduledAt! : (viewing.requestedAt ?? viewing.scheduledAt).toISOString();
          viewing.scheduledAt = futureDate(date);
          viewing.status = ViewingStatus.Confirmed;
          break;
        }
      }
      viewing.requestedAt = null;
    });
  }

  private change(user: User, viewingId: number, apply: (viewing: Viewing) => void) {
    return this.database.transaction(async manager => {
      const query = manager.createQueryBuilder(Viewing, 'viewing').where('viewing.viewingId = :viewingId', { viewingId });
      if (user.userRole === Role.Agent) {
        query.innerJoin('viewing.property', 'property').innerJoin('property.agent', 'agent')
          .andWhere('agent.userId = :userId', { userId: user.userId });
      } else {
        query.andWhere('viewing.userId = :userId', { userId: user.userId });
      }
      const viewing = await query.setLock('pessimistic_write').getOne();
      if (!viewing) throw new NotFoundException('Viewing not found.');
      if (viewing.status === ViewingStatus.Completed || viewing.status === ViewingStatus.Cancelled) {
        throw new ConflictException('This viewing is already finalized.');
      }
      apply(viewing);
      return viewingDetails(await manager.save(Viewing, viewing));
    });
  }
}
