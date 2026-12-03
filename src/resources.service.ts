import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { passwordHash, publicUser } from './auth';
import { AgentAccountDto, AgentDto, AgentPatchDto, InquiryDto, InquiryPatchDto, InquiryQueryDto, PageDto, ProfileDto, PropertyDto, PropertyPatchDto, PropertyQueryDto, TypeDto, TypePatchDto } from './dto';
import { Agent, Inquiry, InquiryStatus, Property, PropertyStatus, PropertyType, Role, User } from './entities';

function pagination({ page, limit }: PageDto) {
  return { skip: (page - 1) * limit, take: limit };
}

function agentDetails({ agentId, contactNumber }: Agent, user: User) {
  return {
    agentId,
    userId: user.userId,
    contactNumber,
    user: { userId: user.userId, ...publicUser(user), isActive: user.isActive },
  };
}

function inquiryDetails({ inquiryId, propertyId, message, inquiryDate, inquiryStatus, reply }: Inquiry) {
  return { inquiryId, propertyId, message, inquiryDate, inquiryStatus, reply };
}

@Injectable()
export class PropertyService {
  constructor(@InjectRepository(Property) private readonly properties: Repository<Property>, private readonly database: DataSource) {}

  list(query: PropertyQueryDto, options: { admin?: boolean; agentUserId?: number } = {}) {
    const { skip, take } = pagination(query);
    const properties = this.properties.createQueryBuilder('property').orderBy('property.propertyId', 'ASC').skip(skip).take(take);
    if (!options.admin) properties.andWhere('property.propertyStatus != :archived', { archived: PropertyStatus.Archived });
    if (options.agentUserId !== undefined) {
      properties.innerJoin('property.agent', 'agent', 'agent.userId = :agentUserId', { agentUserId: options.agentUserId });
    }
    if (query.maxPrice !== undefined) properties.andWhere('property.price <= :maxPrice', { maxPrice: query.maxPrice });
    if (query.bedrooms !== undefined) properties.andWhere('property.bedrooms = :bedrooms', { bedrooms: query.bedrooms });
    if (query.q) properties.andWhere('(LOCATE(:search, property.propertyName) > 0 OR LOCATE(:search, property.location) > 0)', { search: query.q });
    return properties.getMany();
  }

  async get(propertyId: number, includeArchived = false) {
    const property = await this.properties.findOneBy({ propertyId });
    if (!property || (!includeArchived && property.propertyStatus === PropertyStatus.Archived)) {
      throw new NotFoundException('Property not found.');
    }
    return property;
  }

  create(dto: PropertyDto) {
    if (dto.propertyTypeId !== undefined) return this.properties.save(this.properties.create(dto));
    return this.database.transaction(async manager => {
      await manager.createQueryBuilder().insert().into(PropertyType).values({ typeName: 'Condo' }).orIgnore().execute();
      const { propertyTypeId } = await manager.findOneByOrFail(PropertyType, { typeName: 'Condo' });
      return manager.save(Property, manager.create(Property, { ...dto, propertyTypeId }));
    });
  }

  async update(propertyId: number, dto: PropertyPatchDto) {
    await this.get(propertyId, true);
    if (Object.keys(dto).some(key => dto[key as keyof PropertyPatchDto] !== undefined)) {
      const result = await this.properties.update(propertyId, dto);
      if (!result.affected) throw new NotFoundException('Property not found.');
    }
    return this.get(propertyId, true);
  }

  async remove(propertyId: number) {
    const result = await this.properties.update(propertyId, { propertyStatus: PropertyStatus.Archived });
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

  async list(query: PageDto, isActive = true) {
    const agents = await this.agents.find({
      where: { user: { isActive } },
      relations: { user: true },
      order: { agentId: 'ASC' },
      ...pagination(query),
    });
    return agents.map(agent => agentDetails(agent, agent.user));
  }

  async get(agentId: number) {
    const agent = await this.agents.findOne({ where: { agentId }, relations: { user: true } });
    if (!agent) throw new NotFoundException('Agent not found.');
    return agentDetails(agent, agent.user);
  }

  create(dto: AgentDto) {
    return this.database.transaction(async manager => {
      const user = await manager.findOne(User, { where: { userId: dto.userId }, lock: { mode: 'pessimistic_write' } });
      if (!user) throw new BadRequestException('Agent must reference an existing user.');
      if (!user.isActive || user.userRole === Role.Admin) throw new ConflictException('An agent record requires an active non-admin account.');
      await manager.update(User, user.userId, { userRole: Role.Agent });
      const agent = await manager.save(Agent, manager.create(Agent, dto));
      user.userRole = Role.Agent;
      return agentDetails(agent, user);
    });
  }

  async createAccount(dto: AgentAccountDto) {
    const hashed = await passwordHash(dto.password);
    return this.database.transaction(async manager => {
      const user = await manager.save(User, manager.create(User, {
        email: dto.email.toLowerCase(), fullName: dto.fullName, passwordHash: hashed, userRole: Role.Agent,
      }));
      const agent = await manager.save(Agent, manager.create(Agent, { userId: user.userId, contactNumber: dto.contactNumber }));
      return agentDetails(agent, user);
    });
  }

  update(agentId: number, { contactNumber, ...account }: AgentPatchDto) {
    return this.database.transaction(async manager => {
      const agent = await manager.findOne(Agent, { where: { agentId }, lock: { mode: 'pessimistic_write' } });
      if (!agent) throw new NotFoundException('Agent not found.');
      if (contactNumber !== undefined) await manager.update(Agent, agentId, { contactNumber });
      if (Object.values(account).some(value => value !== undefined)) await manager.update(User, agent.userId, account);
      const updated = await manager.findOneOrFail(Agent, { where: { agentId }, relations: { user: true } });
      return agentDetails(updated, updated.user);
    });
  }

  async remove(agentId: number) {
    await this.update(agentId, { isActive: false });
  }
}

@Injectable()
export class InquiryService {
  constructor(@InjectRepository(Inquiry) private readonly inquiries: Repository<Inquiry>, private readonly database: DataSource) {}

  create(user: User, dto: InquiryDto) {
    return this.database.transaction(async manager => {
      const property = await manager.findOne(Property, { where: { propertyId: dto.propertyId }, lock: { mode: 'pessimistic_write' } });
      if (!property || property.propertyStatus === PropertyStatus.Archived) throw new NotFoundException('Property not found.');
      const inquiry = await manager.save(Inquiry, manager.create(Inquiry, { ...dto, userId: user.userId }));
      return inquiryDetails(inquiry);
    });
  }

  async list(user: User, query: InquiryQueryDto) {
    const ownership = user.userRole === Role.Agent ? { property: { agent: { userId: user.userId } } } : { userId: user.userId };
    const where = { ...ownership, inquiryStatus: query.status };
    const inquiries = await this.inquiries.find({ where, order: { inquiryId: 'ASC' }, ...pagination(query) });
    return inquiries.map(inquiryDetails);
  }

  update(user: User, inquiryId: number, dto: InquiryPatchDto) {
    return this.database.transaction(async manager => {
      const inquiry = await manager.createQueryBuilder(Inquiry, 'inquiry')
        .innerJoin('inquiry.property', 'property').innerJoin('property.agent', 'agent')
        .where('inquiry.inquiryId = :inquiryId AND agent.userId = :userId', { inquiryId, userId: user.userId })
        .setLock('pessimistic_write').getOne();
      if (!inquiry) throw new NotFoundException('Inquiry not found.');
      if (dto.inquiryStatus === InquiryStatus.Responded && !(dto.reply ?? inquiry.reply)) {
        throw new BadRequestException('A reply is required to mark an inquiry as responded.');
      }
      inquiry.inquiryStatus = dto.inquiryStatus;
      if (dto.reply !== undefined) inquiry.reply = dto.reply;
      return inquiryDetails(await manager.save(Inquiry, inquiry));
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
