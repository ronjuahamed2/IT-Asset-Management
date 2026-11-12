// prisma/seed.js
// Default seed script for Local SQL hosting
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding default Mainetti IT Operations data into local SQL database...");

  // 1. Seed Sister Concerns
  const companies = [
    { name: "Mainetti Bangladesh Ltd.", code: "MBD", location: "Dhaka HQ", industry: "Garment Accessories", isDefault: true },
    { name: "Mainetti Packaging & Retail Solutions", code: "MPL", location: "Gazipur Unit", industry: "Packaging & Boxes", isDefault: false },
    { name: "Mainetti Care & Logistics", code: "MCL", location: "Chittagong Hub", industry: "Supply Chain & Logistics", isDefault: false },
  ];

  for (const c of companies) {
    await prisma.sisterConcern.upsert({
      where: { name: c.name },
      update: {},
      create: c,
    });
  }

  // 2. Seed Default Categories
  const categories = [
    { name: "Laptop", code: "LPT", description: "Portable business notebooks & ultrabooks" },
    { name: "Desktop", code: "DSK", description: "Workstation computers & all-in-ones" },
    { name: "Monitor", code: "MON", description: "LED/IPS external display monitors" },
    { name: "Mobile", code: "MOB", description: "Company cellphones & smartphones" },
    { name: "Printer", code: "PRT", description: "Thermal, laser & office barcode printers" },
    { name: "Server", code: "SRV", description: "Storage nodes & physical server racks" },
    { name: "Network Equipment", code: "NET", description: "Switches, routers & firewalls" },
    { name: "Peripheral", code: "ACC", description: "Keyboards, mice, UPS & docking stations" },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
  }

  // 3. Seed Default Departments
  const departments = [
    { name: "Information Technology (IT)", code: "IT", head: "Md. Ronju Ahamed" },
    { name: "Human Resources (HR)", code: "HR", head: "HR Manager" },
    { name: "Finance & Accounts", code: "FIN", head: "Chief Financial Officer" },
    { name: "Production & Operations", code: "OPS", head: "Operations Director" },
    { name: "Supply Chain & Logistics", code: "SCM", head: "Supply Chain Lead" },
    { name: "Quality Assurance (QA)", code: "QA", head: "QA Lead" },
    { name: "Administration & Facilities", code: "ADM", head: "Admin Officer" },
  ];

  for (const dept of departments) {
    await prisma.department.upsert({
      where: { name: dept.name },
      update: {},
      create: dept,
    });
  }

  // 4. Seed Default Administrator Account
  await prisma.user.upsert({
    where: { email: "ronjuahamed24@gmail.com" },
    update: {},
    create: {
      name: "Md. Ronju Ahamed",
      username: "admin",
      email: "ronjuahamed24@gmail.com",
      role: "Admin",
      status: "Active",
      permissions: JSON.stringify(["all"]),
    },
  });

  console.log("✅ Seed completed successfully! All default companies, categories, and admin initialized.");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
