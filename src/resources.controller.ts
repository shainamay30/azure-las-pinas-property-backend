import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, Public, publicUser, Roles } from './auth';
import { AgentDto, AgentPatchDto, InquiryDto, InquiryPatchDto, InquiryQueryDto, PageDto, ProfileDto, PropertyDto, PropertyPatchDto, PropertyQueryDto, TypeDto, TypePatchDto } from './dto';
import { Role, User } from './entities';
import { AgentService, InquiryService, ProfileService, PropertyService, PropertyTypeService } from './resources.service';

@Controller('properties')
export class PropertyController {
  constructor(private readonly service: PropertyService) {}

  @Public() @Get()
  list(@Query() query: PropertyQueryDto) { return this.service.list(query); }

  @Public() @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }

  @Roles(Role.Admin) @Post()
  create(@Body() dto: PropertyDto) { return this.service.create(dto); }

  @Roles(Role.Admin) @Put(':id')
  replace(@Param('id', ParseIntPipe) id: number, @Body() dto: PropertyDto) { return this.service.update(id, dto); }

  @Roles(Role.Admin) @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: PropertyPatchDto) { return this.service.update(id, dto); }

  @Roles(Role.Admin) @Delete(':id') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@Controller('property-types')
export class PropertyTypeController {
  constructor(private readonly service: PropertyTypeService) {}

  @Public() @Get()
  list(@Query() query: PageDto) { return this.service.list(query); }

  @Public() @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }

  @Roles(Role.Admin) @Post()
  create(@Body() dto: TypeDto) { return this.service.create(dto); }

  @Roles(Role.Admin) @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: TypePatchDto) { return this.service.update(id, dto); }

  @Roles(Role.Admin) @Delete(':id') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@Controller('agents')
export class AgentController {
  constructor(private readonly service: AgentService) {}

  @Roles(Role.Admin) @Get()
  list(@Query() query: PageDto) { return this.service.list(query); }

  @Roles(Role.Admin) @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }

  @Roles(Role.Admin) @Post()
  create(@Body() dto: AgentDto) { return this.service.create(dto); }

  @Roles(Role.Admin) @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: AgentPatchDto) { return this.service.update(id, dto); }

  @Roles(Role.Admin) @Delete(':id') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@Controller('users/me')
export class ProfileController {
  constructor(private readonly service: ProfileService) {}

  @Get()
  get(@CurrentUser() user: User) { return publicUser(user); }

  @Patch()
  update(@CurrentUser() user: User, @Body() dto: ProfileDto) { return this.service.update(user, dto); }
}

@Controller('inquiries')
export class InquiryController {
  constructor(private readonly service: InquiryService) {}

  @Post() @Throttle({ default: { limit: 20, ttl: 60000 } })
  create(@CurrentUser() user: User, @Body() dto: InquiryDto) { return this.service.create(user, dto); }

  @Roles(Role.Agent, Role.Admin) @Get()
  list(@CurrentUser() user: User, @Query() query: InquiryQueryDto) { return this.service.list(user, query); }

  @Roles(Role.Agent, Role.Admin) @Patch(':id')
  update(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: InquiryPatchDto) {
    return this.service.update(user, id, dto);
  }
}

