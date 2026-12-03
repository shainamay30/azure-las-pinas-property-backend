import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, Public, publicUser, Roles } from '../auth';
import { InquiryDto, InquiryQueryDto, PageDto, ProfileDto, PropertyQueryDto, SeekerViewingPatchDto, ViewingDto } from '../dto';
import { Role, User } from '../entities';
import { InquiryService, ProfileService, PropertyService, PropertyTypeService } from '../resources.service';
import { ViewingsService } from '../viewings.service';

@Controller('properties')
export class SeekerPropertyController {
  constructor(private readonly service: PropertyService) {}

  @Public() @Get()
  list(@Query() query: PropertyQueryDto) { return this.service.list(query); }

  @Public() @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }
}

@Controller('property-types')
export class SeekerPropertyTypeController {
  constructor(private readonly service: PropertyTypeService) {}

  @Public() @Get()
  list(@Query() query: PageDto) { return this.service.list(query); }

  @Public() @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }
}

@Controller('users/me')
export class ProfileController {
  constructor(private readonly service: ProfileService) {}

  @Get()
  get(@CurrentUser() user: User) { return publicUser(user); }

  @Patch()
  update(@CurrentUser() user: User, @Body() dto: ProfileDto) { return this.service.update(user, dto); }
}

@Roles(Role.Seeker)
@Controller('inquiries')
export class SeekerInquiryController {
  constructor(private readonly service: InquiryService) {}

  @Get('me')
  list(@CurrentUser() user: User, @Query() query: InquiryQueryDto) { return this.service.list(user, query); }

  @Post() @Throttle({ default: { limit: 20, ttl: 60000 } })
  create(@CurrentUser() user: User, @Body() dto: InquiryDto) { return this.service.create(user, dto); }
}

@Roles(Role.Seeker)
@Controller('viewings')
export class SeekerViewingController {
  constructor(private readonly service: ViewingsService) {}

  @Get('me')
  list(@CurrentUser() user: User, @Query() query: PageDto) { return this.service.list(user, query); }

  @Post()
  create(@CurrentUser() user: User, @Body() dto: ViewingDto) { return this.service.create(user, dto); }

  @Patch(':id/request')
  requestChange(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: SeekerViewingPatchDto) {
    return this.service.requestChange(user, id, dto);
  }
}
