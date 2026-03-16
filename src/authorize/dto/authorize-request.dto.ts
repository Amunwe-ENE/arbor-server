import { IsString, IsObject, IsArray, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class EntityUid {
  @ApiProperty({ example: 'Customer' })
  @IsString()
  type: string;

  @ApiProperty({ example: 'alice' })
  @IsString()
  id: string;
}

class CedarEntityDto {
  @ApiProperty({ type: EntityUid })
  @ValidateNested()
  @Type(() => EntityUid)
  uid: EntityUid;

  @ApiProperty({ example: { verified: true, dailyLimit: 1000 } })
  @IsObject()
  attrs: Record<string, any>;

  @ApiProperty({ type: [EntityUid], example: [] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EntityUid)
  parents: EntityUid[];
}

export class AuthorizeRequestDto {
  @ApiProperty({ example: 'Customer::"alice"', description: 'Cedar principal string' })
  @IsString()
  principal: string;

  @ApiProperty({ example: 'Action::"viewPayment"', description: 'Cedar action string' })
  @IsString()
  action: string;

  @ApiProperty({ example: 'Payment::"pay-123"', description: 'Cedar resource string' })
  @IsString()
  resource: string;

  @ApiProperty({ example: {}, required: false, description: 'Additional context for evaluation' })
  @IsObject()
  @IsOptional()
  context?: Record<string, any>;

  @ApiProperty({ type: [CedarEntityDto], description: 'Cedar entities for evaluation' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CedarEntityDto)
  entities: CedarEntityDto[];
}
