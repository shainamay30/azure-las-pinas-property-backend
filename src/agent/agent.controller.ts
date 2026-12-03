import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query } from '@nestjs/common';
import { CurrentUser, Roles } from '../auth';
import { AgentViewingPatchDto, InquiryPatchDto, InquiryQueryDto, PageDto, PropertyQueryDto } from '../dto';
import { Role, User } from '../entities';
import { InquiryService, PropertyService } from '../resources.service';
import { ViewingsService } from '../viewings.service';

@Roles(Role.Agent)
@Controller('agent')
export class AgentWorkspaceController {
  constructor(private readonly properties: PropertyService, private readonly inquiries: InquiryService, private readonly viewings: ViewingsService) {}

  @Get('properties')
  listProperties(@CurrentUser() user: User, @Query() query: PropertyQueryDto) {
    return this.properties.list(query, { agentUserId: user.userId });
  }

  @Get('inquiries')
  listInquiries(@CurrentUser() user: User, @Query() query: InquiryQueryDto) { return this.inquiries.list(user, query); }

  @Patch('inquiries/:id')
  reply(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: InquiryPatchDto) {
    return this.inquiries.update(user, id, dto);
  }

  @Get('viewings')
  listViewings(@CurrentUser() user: User, @Query() query: PageDto) { return this.viewings.list(user, query); }

  @Patch('viewings/:id')
  respond(@CurrentUser() user: User, @Param('id', ParseIntPipe) id: number, @Body() dto: AgentViewingPatchDto) {
    return this.viewings.respond(user, id, dto);
  }
}
