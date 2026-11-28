import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, Repository } from 'typeorm';
import { publicUser } from './auth';
import { AgentDto, AgentPatchDto, InquiryDto, InquiryPatchDto, InquiryQueryDto, PageDto, ProfileDto, PropertyDto, PropertyPatchDto, PropertyQueryDto, TypeDto, TypePatchDto } from './dto';
import { Agent, Inquiry, Property, PropertyType, Role, User } from './entities';

function pagination({ page, limit }: PageDto) {
  return { skip: (page - 1) * limit, take: limit };
}

@Injectable()
export class PropertyService {
  constructor(@InjectRepository(Property) private readonly properties: Repository<Property>) {}

  list(query: PropertyQueryDto) {
    const { skip, take } = pagination(query);
    const properties = this.properties.createQueryBuilder('property').orderBy('property.propertyId', 'ASC').skip(skip).take(take);
    if (query.bedrooms !== undefined) properties.andWhere('property.bedrooms = :bedrooms', { bedrooms: query.bedrooms });
    if (query.q) properties.andWhere('(LOCATE(:search, property.propertyName) > 0 OR LOCATE(:search, property.location) > 0)', { search: query.q });
    return properties.getMany();
  }

  async get(propertyId: number) {
    const property = await this.properties.findOneBy({ propertyId });
    if (!property) throw new NotFoundException('Property not found.');
    return property;
  }

  create(dto: PropertyDto) {
    return this.properties.save(this.properties.create(dto));
  }

  async update(propertyId: number, dto: PropertyPatchDto) {
    await this.get(propertyId);
    if (Object.keys(dto).some(key => dto[key as keyof PropertyPatchDto] !== undefined)) {
      const result = await this.properties.update(propertyId, dto);
      if (!result.affected) throw new NotFoundException('Property not found.');
    }
    return this.get(propertyId);
  }

  async remove(propertyId: number) {
    const result = await this.properties.delete(propertyId);
    if (!result.affected) throw new NotFoundException('Property not found.');
  }
}

@Injectable()
export class PropertyTypeService {
  constructor(@InjectRepository(PropertyType) private readonly types: Repository<PropertyType>) {}

  list(query: PageDto) {
    return this.types.find({ order: { propertyTypeId: 'ASC' }, ...pagination(query) });
  }

  async get(propertyTypeId: number) {
    const type = await this.types.findOneBy({ propertyTypeId });
    if (!type) throw new NotFoundException('Property type not found.');
    return type;
  }

  create(dto: TypeDto) {
    return this.types.save(this.types.create(dto));
  }

  async update(propertyTypeId: number, dto: TypePatchDto) {
    await this.get(propertyTypeId);
    if (dto.typeName !== undefined || dto.typeDescription !== undefined) {
      const result = await this.types.update(propertyTypeId, dto);
      if (!result.affected) throw new NotFoundException('Property type not found.');
    }
    return this.get(propertyTypeId);
  }

  async remove(propertyTypeId: number) {
    const result = await this.types.delete(propertyTypeId);
    if (!result.affected) throw new NotFoundException('Property type not found.');
  }
}

@Injectable()
export class AgentService {
  constructor(@InjectRepository(Agent) private readonly agents: Repository<Agent>, private readonly database: DataSource) {}

  list(query: PageDto) {
    return this.agents.find({ order: { agentId: 'ASC' }, ...pagination(query) });
  }

  async get(agentId: number) {
    const agent = await this.agents.findOneBy({ agentId });
    if (!agent) throw new NotFoundException('Agent not found.');
    return agent;
  }

  create(dto: AgentDto) {
    return this.database.transaction(async manager => {
      const user = await manager.findOne(User, { where: { userId: dto.userId }, lock: { mode: 'pessimistic_write' } });
      if (!user) throw new BadRequestException('Agent must reference an existing user.');
      if (user.userRole !== Role.Seeker) throw new ConflictException('Only a seeker can be promoted to agent.');
      const agent = await manager.save(Agent, manager.create(Agent, dto));
      await manager.update(User, user.userId, { userRole: Role.Agent });
      return agent;
    });
  }

  async update(agentId: number, dto: AgentPatchDto) {
    const result = await this.agents.update(agentId, dto);
    if (!result.affected) throw new NotFoundException('Agent not found.');
    return this.get(agentId);
  }

  async remove(agentId: number) {
    const agent = await this.get(agentId);
    await this.database.transaction(async manager => {
      await manager.findOne(User, { where: { userId: agent.userId }, lock: { mode: 'pessimistic_write' } });
      const result = await manager.delete(Agent, agentId);
      if (!result.affected) throw new NotFoundException('Agent not found.');
      await manager.update(User, agent.userId, { userRole: Role.Seeker });
    });
  }
}

@Injectable()
export class InquiryService {
  constructor(@InjectRepository(Inquiry) private readonly inquiries: Repository<Inquiry>, private readonly database: DataSource) {}

  create(user: User, dto: InquiryDto) {
    return this.inquiries.save(this.inquiries.create({ ...dto, userId: user.userId }));
  }

  list(user: User, query: InquiryQueryDto) {
    const where: FindOptionsWhere<Inquiry> = {};
    if (query.status) where.inquiryStatus = query.status;
    if (user.userRole === Role.Agent) where.property = { agent: { userId: user.userId } };
    return this.inquiries.find({ where, order: { inquiryId: 'ASC' }, ...pagination(query) });
  }

  update(user: User, inquiryId: number, dto: InquiryPatchDto) {
    return this.database.transaction(async manager => {
      const inquiry = await manager.findOne(Inquiry, { where: { inquiryId }, lock: { mode: 'pessimistic_write' } });
      if (!inquiry) throw new NotFoundException('Inquiry not found.');
      if (user.userRole === Role.Agent) {
        const property = await manager.findOne(Property, {
          where: { propertyId: inquiry.propertyId }, lock: { mode: 'pessimistic_read' },
        });
        if (!property) throw new NotFoundException('Inquiry not found.');
        const agent = await manager.findOne(Agent, {
          where: { agentId: property.agentId, userId: user.userId }, lock: { mode: 'pessimistic_read' },
        });
        if (!agent) throw new NotFoundException('Inquiry not found.');
      }
      inquiry.inquiryStatus = dto.inquiryStatus;
      return manager.save(Inquiry, inquiry);
    });
  }
}

@Injectable()
export class ProfileService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async update(user: User, dto: ProfileDto) {
    await this.users.update(user.userId, dto);
    return publicUser(await this.users.findOneByOrFail({ userId: user.userId }));
  }
}

