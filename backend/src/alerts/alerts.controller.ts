import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IsIn, IsInt, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../users/user.entity';
import { AlertsService } from './alerts.service';

class CreateAlertRuleDto {
  @IsIn(['CPU', 'RAM'])
  metricType: string;

  @IsNumber()
  @Min(1)
  @Max(100)
  threshold: number;

  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  severity: string;

  @IsInt()
  serverId: number;
}

class UpdateAlertRuleDto {
  @IsOptional()
  @IsIn(['CPU', 'RAM'])
  metricType?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  threshold?: number;

  @IsOptional()
  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  severity?: string;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class AlertsController {
  constructor(private readonly alertsService: AlertsService) {}

  @Get('alert-rules')
  findAllRules(@Query('serverId') serverId?: string) {
    return this.alertsService.findAllRules(
      serverId ? Number(serverId) : undefined,
    );
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post('alert-rules')
  createRule(@Body() dto: CreateAlertRuleDto) {
    return this.alertsService.createRule(dto);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch('alert-rules/:id')
  updateRule(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAlertRuleDto,
  ) {
    return this.alertsService.updateRule(id, dto);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Delete('alert-rules/:id')
  deleteRule(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.deleteRule(id);
  }

  @Get('alerts')
  findAllAlerts(
    @Query('status') status?: string,
    @Query('severity') severity?: string,
  ) {
    return this.alertsService.findAllAlerts({ status, severity });
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch('alerts/:id/acknowledge')
  acknowledge(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.updateAlertStatus(id, 'ACKNOWLEDGED');
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch('alerts/:id/resolve')
  resolve(@Param('id', ParseIntPipe) id: number) {
    return this.alertsService.updateAlertStatus(id, 'RESOLVED');
  }
}
