import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');

  // 1. Create a default Tenant for the Super Admin
  const hqTenant = await prisma.tenant.upsert({
    where: { subdomain: 'hq' },
    update: {},
    create: {
      name: 'Titanexa HQ',
      subdomain: 'hq',
    },
  });

  // 2. Create the SUPER_ADMIN role
  const superAdminRole = await prisma.role.upsert({
    where: { name: 'SUPER_ADMIN' },
    update: {},
    create: { name: 'SUPER_ADMIN' },
  });

  // 3. Create the first Super Admin User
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

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

  // 1. Create all possible permissions
  const permissions = [
    'customer:read', 'customer:write', 'customer:delete',
    'package:read', 'package:write',
    'payment:read', 'payment:write',
    'ticket:read', 'ticket:write',
    'reseller:read', 'reseller:write',
    'staff:read', 'staff:write',
    'permissions:read', 'permissions:write'
  ];

  for (const name of permissions) {
    await prisma.permission.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log('Permissions created/verified.');

  // 2. Create core roles
  const superAdminRole = await prisma.role.upsert({
    where: { id: 'super_admin_role' }, // Use a predictable ID
    update: {},
    create: { id: 'super_admin_role', name: 'SUPER_ADMIN' },
  });

  const adminRole = await prisma.role.upsert({
    where: { id: 'admin_role' },
    update: {},
    create: { id: 'admin_role', name: 'ADMIN' },
  });

  const userRole = await prisma.role.upsert({
    where: { id: 'user_role' },
    update: {},
    create: { id: 'user_role', name: 'USER' },
  });
  console.log('Roles created/verified.');

  // 3. Assign all permissions to SUPER_ADMIN role
  const allPermissions = await prisma.permission.findMany();
  for (const permission of allPermissions) {
    await prisma.rolePermission.upsert({
        where: { id: `${superAdminRole.id}_${permission.id}` },
        update: {},
        create: {
            id: `${superAdminRole.id}_${permission.id}`,
            roleId: superAdminRole.id,
            permissionId: permission.id,
        },
    });
  }
  console.log('Super Admin permissions assigned.');

  // 4. Create the first Super Admin User
  const hashedPassword = await hash('superadmin123', 12);
  await prisma.user.upsert({
    where: { email: 'superadmin@titanexa.com' },
    update: {},
    create: {
      email: 'superadmin@titanexa.com',
      name: 'Super Admin',
      password: hashedPassword,
      roleId: superAdminRole.id,
    },
  });
  console.log('Super Admin user created/verified.');
  
  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });