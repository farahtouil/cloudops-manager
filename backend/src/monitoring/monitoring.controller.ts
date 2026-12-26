import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../users/user.entity';
import { MonitoringService } from './monitoring.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('monitoring')
export class MonitoringController {
  constructor(private readonly monitoringService: MonitoringService) {}

  @Get('summary')
  getSummary(@Query('projectId') projectId?: string) {
    return this.monitoringService.getDashboardSummary(
      projectId ? Number(projectId) : undefined,
    );
  }

  @Get('metrics')
  getMetrics(
    @Query('serverId') serverId?: string,
    @Query('limit') limit?: string,
  ) {
    return this.monitoringService.getMetrics(
      serverId ? Number(serverId) : undefined,
      limit ? Number(limit) : 30,
    );
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post('simulate')
  triggerSimulation() {
    return this.monitoringService.collectSimulatedMetrics();
  }
}
