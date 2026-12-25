import 'reflect-metadata';
import { AuthModule } from './auth.module';
import { DatabaseModule } from '../database/database.module';

describe('AuthModule wiring', () => {
  it('imports the module that provides the PostgreSQL pool', () => {
    const imports = Reflect.getMetadata('imports', AuthModule) as unknown[];
    expect(imports).toContain(DatabaseModule);
  });
});
