import { Injectable } from '@nestjs/common';
import { PrincipalResolver } from '@arbor-authz/nestjs';

@Injectable()
export class TestPrincipalResolver implements PrincipalResolver {
  resolve(user: any, _request: any): string {
    if (user.type === 'staff') return `StaffMember::"${user.id}"`;
    return `Customer::"${user.id}"`;
  }
}
