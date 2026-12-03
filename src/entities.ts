import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn } from 'typeorm';

export enum Role { Seeker = 'Seeker', Agent = 'Agent', Admin = 'Admin' }
export enum PropertyStatus { Available = 'Available', Unavailable = 'Unavailable', Archived = 'Archived' }
export enum InquiryStatus { Pending = 'Pending', Responded = 'Responded', Closed = 'Closed' }
export enum ViewingStatus {
  Pending = 'Pending', Confirmed = 'Confirmed', Completed = 'Completed', Cancelled = 'Cancelled',
  RescheduleRequested = 'RescheduleRequested', CancellationRequested = 'CancellationRequested',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn() userId: number;
  @Column({ length: 120 }) fullName: string;
  @Column({ length: 254, unique: true }) email: string;
  @Column({ type: 'varchar', length: 60, nullable: true, select: false }) passwordHash: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true, unique: true, select: false }) googleSubject: string | null;
  @Column({ type: 'enum', enum: Role, default: Role.Seeker }) userRole: Role;
  @Column({ default: true }) isActive: boolean;
}

@Entity('agents')
export class Agent {
  @PrimaryGeneratedColumn() agentId: number;
  @Column({ unique: true }) userId: number;
  @Column({ length: 30 }) contactNumber: string;
  @OneToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user: User;
}

@Entity('property_types')
export class PropertyType {
  @PrimaryGeneratedColumn() propertyTypeId: number;
  @Column({ length: 80, unique: true }) typeName: string;
  @Column({ type: 'varchar', length: 500, nullable: true }) typeDescription: string | null;
}

@Entity('properties')
export class Property {
  @PrimaryGeneratedColumn() propertyId: number;
  @Column({ length: 150 }) propertyName: string;
  @Column() propertyTypeId: number;
  @Column({ unsigned: true }) bedrooms: number;
  @Column({ type: 'decimal', precision: 14, scale: 2, transformer: {
    to: (value: number) => value, from: (value: string) => Number(value),
  } }) price: number;
  @Column({ length: 255 }) location: string;
  @Column({ type: 'text' }) description: string;
  @Column({ type: 'varchar', length: 2048, nullable: true }) imageUrl: string | null;
  @Column({ type: 'enum', enum: PropertyStatus }) propertyStatus: PropertyStatus;
  @Column() agentId: number;
  @ManyToOne(() => PropertyType, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'propertyTypeId' })
  propertyType: PropertyType;
  @ManyToOne(() => Agent, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'agentId' })
  agent: Agent;
}

@Entity('inquiries')
export class Inquiry {
  @PrimaryGeneratedColumn() inquiryId: number;
  @Column() userId: number;
  @Column() propertyId: number;
  @Column({ type: 'text' }) message: string;
  @Column({ type: 'text', nullable: true }) reply: string | null;
  @CreateDateColumn({ type: 'datetime' }) inquiryDate: Date;
  @Column({ type: 'enum', enum: InquiryStatus, default: InquiryStatus.Pending })
  inquiryStatus: InquiryStatus;
  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user: User;
  @ManyToOne(() => Property, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'propertyId' })
  property: Property;
}

@Entity('viewings')
export class Viewing {
  @PrimaryGeneratedColumn() viewingId: number;
  @Column() userId: number;
  @Column() propertyId: number;
  @Column({ type: 'datetime' }) scheduledAt: Date;
  @Column({ type: 'datetime', nullable: true }) requestedAt: Date | null;
  @Column({ type: 'enum', enum: ViewingStatus, default: ViewingStatus.Pending }) status: ViewingStatus;
  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'userId' })
  user: User;
  @ManyToOne(() => Property, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'propertyId' })
  property: Property;
}

export const entities = [User, Agent, PropertyType, Property, Inquiry, Viewing];

