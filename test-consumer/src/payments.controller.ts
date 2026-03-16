import { Controller, Get, Post, Param, Body, UseGuards } from '@nestjs/common';
import {
  AuthzGuard,
  CedarAction,
  CedarResource,
  CedarContext,
  SkipAuthz,
} from '@arbor-authz/nestjs';

@Controller('payments')
@UseGuards(AuthzGuard)
export class PaymentsController {
  @Post()
  @CedarAction('createPayment')
  @CedarResource('Payment::"new"')
  @CedarContext((req: any) => ({ amount: req.body?.amount ?? 0 }))
  create(@Body() body: { amount: number; currency?: string }) {
    return { id: 'pay-new-1', status: 'created', amount: body.amount };
  }

  @Get(':id')
  @CedarAction('viewPayment')
  @CedarResource((req: any) => `Payment::"${req.params.id}"`)
  findOne(@Param('id') id: string) {
    return { id, amount: 500, status: 'pending' };
  }

  @Post(':id/refund')
  @CedarAction('refundPayment')
  @CedarResource((req: any) => `Payment::"${req.params.id}"`)
  refund(@Param('id') id: string) {
    return { id, status: 'refunded' };
  }

  @Get('health/check')
  @SkipAuthz()
  healthCheck() {
    return { status: 'ok' };
  }
}
