import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsInt, IsNumber, IsOptional, IsString, IsUrl, Length, Matches, Max, Min, ValidateIf } from 'class-validator';
import { InquiryStatus, PropertyStatus } from './entities';

function Trim() {
  return Transform(({ value }) => typeof value === 'string' ? value.trim() : value);
}

function Optional() {
  return ValidateIf((_object, value) => value !== undefined);
}

export class LoginDto {
  @Trim() @IsEmail() @Length(3, 254) email: string;
  @IsString() @Length(1, 72) password: string;
}

export class GoogleLoginDto {
  @IsString() @Length(16, 8192) idToken: string;
}

export class ProfileDto {
  @Trim() @IsString() @Length(1, 120) fullName: string;
}

export class RegisterDto extends LoginDto {
  @Trim() @IsString() @Length(1, 120) fullName: string;
  @IsString() @Length(12, 72) declare password: string;
}

export class TypeDto {
  @Trim() @IsString() @Length(1, 80) typeName: string;
  @IsOptional() @Trim() @IsString() @Length(1, 500) typeDescription: string | null = null;
}

export class TypePatchDto {
  @Optional() @Trim() @IsString() @Length(1, 80) typeName?: string;
  @IsOptional() @Trim() @IsString() @Length(1, 500) typeDescription?: string | null;
}

export class AgentPatchDto {
  @Trim() @Matches(/^[+0-9][0-9 ()-]{6,29}$/) contactNumber: string;
}

export class AgentDto extends AgentPatchDto {
  @IsInt() @Min(1) userId: number;
}

export class PropertyDto {
  @Trim() @IsString() @Length(1, 150) propertyName: string;
  @IsInt() @Min(1) propertyTypeId: number;
  @IsInt() @Min(0) @Max(100) bedrooms: number;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) price: number;
  @Trim() @IsString() @Length(1, 255) location: string;
  @Trim() @IsString() @Length(1, 5000) description: string;
  @IsOptional() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @Length(1, 2048) imageUrl: string | null = null;
  @IsEnum(PropertyStatus) propertyStatus: PropertyStatus;
  @IsInt() @Min(1) agentId: number;
}

export class PropertyPatchDto {
  @Optional() @Trim() @IsString() @Length(1, 150) propertyName?: string;
  @Optional() @IsInt() @Min(1) propertyTypeId?: number;
  @Optional() @IsInt() @Min(0) @Max(100) bedrooms?: number;
  @Optional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(999999999999.99) price?: number;
  @Optional() @Trim() @IsString() @Length(1, 255) location?: string;
  @Optional() @Trim() @IsString() @Length(1, 5000) description?: string;
  @IsOptional() @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @Length(1, 2048) imageUrl?: string | null;
  @Optional() @IsEnum(PropertyStatus) propertyStatus?: PropertyStatus;
  @Optional() @IsInt() @Min(1) agentId?: number;
}

export class PageDto {
  @Optional() @Transform(({ value }) => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value)
  @IsInt() @Min(1) @Max(100000) page = 1;
  @Optional() @Transform(({ value }) => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value)
  @IsInt() @Min(1) @Max(100) limit = 20;
}

export class PropertyQueryDto extends PageDto {
  @Optional() @Transform(({ value }) => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value)
  @IsInt() @Min(0) @Max(100) bedrooms?: number;
  @Optional() @Trim() @IsString() @Length(1, 100) q?: string;
}

export class InquiryDto {
  @IsInt() @Min(1) propertyId: number;
  @Trim() @IsString() @Length(1, 3000) message: string;
}

export class InquiryPatchDto {
  @IsEnum(InquiryStatus) inquiryStatus: InquiryStatus;
}

export class InquiryQueryDto extends PageDto {
  @Optional() @IsEnum(InquiryStatus) status?: InquiryStatus;
}

