import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');
  // 1. Create a default Tenant for the Super Admin
  const hqTenant = await prisma.tenant.upsert({ where: { subdomain: 'hq' }, update: {}, create: { name: 'Titanexa HQ', subdomain: 'hq' } });

  // 2. Create roles
  const superAdminRole = await prisma.role.upsert({ where: { name: 'SUPER_ADMIN' }, update: {}, create: { name: 'SUPER_ADMIN' } });
  const adminRole = await prisma.role.upsert({ where: { name: 'ADMIN' }, update: {}, create: { name: 'ADMIN', tenantId: hqTenant.id } }); // Example tenant-specific role
  const userRole = await prisma.role.upsert({ where: { name: 'USER' }, update: {}, create: { name: 'USER' } });
  const resellerAdminRole = await prisma.role.upsert({ where: { name: 'RESELLER_ADMIN' }, update: {}, create: { name: 'RESELLER_ADMIN' } });
  
  // 3. Create permissions (add all you need)
  const permissions = ['customer:read', 'customer:write', 'ticket:read', 'ticket:write', 'tenant:read', 'build:request'];
  for (const name of permissions) {
    await prisma.permission.upsert({ where: { name }, update: {}, create: { name } });
  }

  // 4. Assign all permissions to Super Admin
  const allPermissions = await prisma.permission.findMany();
  for (const p of allPermissions) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: superAdminRole.id, permissionId: p.id } },
      update: {},
      create: { roleId: superAdminRole.id, permissionId: p.id },
    });
  }

  // 5. Create the first Super Admin User
  const hashedPassword = await hash('superadmin123', 12);
  await prisma.user.upsert({
    where: { email: 'superadmin@titanexa.com' },
    update: {},
    create: {
      email: 'superadmin@titanexa.com',
      name: 'Super Admin',
      password: hashedPassword,
      roleId: superAdminRole.id,
      tenantId: hqTenant.id,
    },
  });
  console.log('Seeding finished.');
}
main().catch(e => console.error(e)).finally(async () => await prisma.$disconnect());