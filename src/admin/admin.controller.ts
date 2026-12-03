import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { Roles } from '../auth';
import { AgentAccountDto, AgentDto, AgentPatchDto, CreatePropertyDto, PageDto, PropertyDto, PropertyPatchDto, PropertyQueryDto, TypeDto, TypePatchDto } from '../dto';
import { Role } from '../entities';
import { AgentService, PropertyService, PropertyTypeService } from '../resources.service';

@Roles(Role.Admin)
@Controller('properties')
export class AdminPropertyController {
  constructor(private readonly service: PropertyService) {}

  @Get('admin')
  list(@Query() query: PropertyQueryDto) { return this.service.list(query, { admin: true }); }

  @Post()
  create(@Body() dto: CreatePropertyDto) { return this.service.create(dto); }

  @Put(':id')
  replace(@Param('id', ParseIntPipe) id: number, @Body() dto: PropertyDto) { return this.service.update(id, dto); }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: PropertyPatchDto) { return this.service.update(id, dto); }

  @Delete(':id') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@Roles(Role.Admin)
@Controller('property-types')
export class AdminPropertyTypeController {
  constructor(private readonly service: PropertyTypeService) {}

  @Post()
  create(@Body() dto: TypeDto) { return this.service.create(dto); }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: TypePatchDto) { return this.service.update(id, dto); }

  @Delete(':id') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}

@Roles(Role.Admin)
@Controller('agents')
export class AgentController {
  constructor(private readonly service: AgentService) {}

  @Get()
  list(@Query() query: PageDto) { return this.service.list(query); }

  @Get('deleted')
  listDeleted(@Query() query: PageDto) { return this.service.list(query, false); }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) { return this.service.get(id); }

  @Post()
  create(@Body() dto: AgentDto) { return this.service.create(dto); }

  @Post('accounts')
  createAccount(@Body() dto: AgentAccountDto) { return this.service.createAccount(dto); }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: AgentPatchDto) { return this.service.update(id, dto); }

  @Delete(':id') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}
