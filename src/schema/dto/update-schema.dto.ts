import { IsString, IsOptional } from 'class-validator';

export class UpdateSchemaDto {
  @IsString()
  schemaText: string;

  @IsString()
  @IsOptional()
  updatedBy?: string;
}
