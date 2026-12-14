const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function ensurePositionByName(name, data) {
  const existing = await prisma.position.findFirst({ where: { name } });
  if (existing) return existing;
  return prisma.position.create({ data });
}

async function main() {
  console.log("Seeding start...");

  const roleNames = [
    "SUPER_ADMIN",
    "CREATOR",
    "EDITOR",
    "APPROVAL_1",
    "APPROVAL_2",
    "APPROVAL_3",
    "APPROVAL_4",
    "REVISE",
    "EXPORT",
  ];

  const roles = {};
  for (const name of roleNames) {
    const role = await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    roles[name] = role;
  }
  console.log("Roles seeded");

  const outageBidang = await prisma.bidang.upsert({
    where: { code: "OUTAGE" },
    update: {},
    create: {
      name: "Bidang Outage",
      code: "OUTAGE",
    },
  });

  const harLisBidang = await prisma.bidang.upsert({
    where: { code: "HAR_LIS" },
    update: {},
    create: {
      name: "Bidang Pemeliharaan Listrik",
      code: "HAR_LIS",
    },
  });

  const harMecBidang = await prisma.bidang.upsert({
    where: { code: "HAR_MEC" },
    update: {},
    create: {
      name: "Bidang Pemeliharaan Mesin",
      code: "HAR_MEC",
    },
  });

  const harBopBidang = await prisma.bidang.upsert({
    where: { code: "HAR_BOP" },
    update: {},
    create: {
      name: "Bidang Pemeliharaan BOP",
      code: "HAR_BOP",
    },
  });

  const k3Bidang = await prisma.bidang.upsert({
    where: { code: "K3" },
    update: {},
    create: {
      name: "Bidang K3",
      code: "K3",
    },
  });

  const umumBidang = await prisma.bidang.upsert({
    where: { code: "UMUM" },
    update: {},
    create: {
      name: "Bidang Umum",
      code: "UMUM",
    },
  });

  const harInsBidang = await prisma.bidang.upsert({
    where: { code: "HAR_INC" },
    update: {},
    create: {
      name: "Bidang Pemeliharaan Instrumen",
      code: "HAR_INC",
    },
  });

  console.log("All Bidang seeded");

  const superAdminPosition = await ensurePositionByName("Super Admin", {
    name: "Super Admin",
    isGlobal: true,
    isActive: true,
  });

  const soBoiler = await ensurePositionByName(
    "SENIOR OFFICER ENJINIRING BOILER DAN HRSG UBP CLG",
    {
      name: "SENIOR OFFICER ENJINIRING BOILER DAN HRSG UBP CLG",
      bidangId: outageBidang.id,
      levelOrder: 1,
    }
  );

  const officerOutage = await ensurePositionByName(
    "OFFICER PERENCANAAN OUTAGE CLG PGU",
    {
      name: "OFFICER PERENCANAAN OUTAGE CLG PGU",
      bidangId: outageBidang.id,
      levelOrder: 2,
    }
  );

  const soHarLis = await ensurePositionByName(
    "SENIOR OFFICER ENJINIRING LISTRIK UBP CLG",
    {
      name: "SENIOR OFFICER ENJINIRING LISTRIK UBP CLG",
      bidangId: harLisBidang.id,
      levelOrder: 1,
    }
  );

  const tlHarLis = await ensurePositionByName(
    "TEAM LEADER PEMELIHARAAN LISTRIK UNIT DAN BOP UBP CLG",
    {
      name: "TEAM LEADER PEMELIHARAAN LISTRIK UNIT DAN BOP UBP CLG",
      bidangId: harLisBidang.id,
      levelOrder: 2,
    }
  );

  const soHarMec = await ensurePositionByName(
    "SENIOR OFFICER ENJINIRING LISTRIK UBP CLG",
    {
      // Mesin creators use SO and TL Listrik per spec.
      name: "SENIOR OFFICER ENJINIRING LISTRIK UBP CLG",
      bidangId: harMecBidang.id,
      levelOrder: 1,
    }
  );

  const soTurbineMesin = await ensurePositionByName(
    "SENIOR OFFICER ENJINIRING TURBIN DAN GENERATOR UBP CLG",
    {
      name: "SENIOR OFFICER ENJINIRING TURBIN DAN GENERATOR UBP CLG",
      bidangId: harMecBidang.id,
      levelOrder: 1,
    }
  );

  const tlHarMec = await ensurePositionByName(
    "TEAM LEADER PEMELIHARAAN LISTRIK UNIT DAN BOP UBP CLG",
    {
      name: "TEAM LEADER PEMELIHARAAN LISTRIK UNIT DAN BOP UBP CLG",
      bidangId: harMecBidang.id,
      levelOrder: 2,
    }
  );

  const tlMesin = await ensurePositionByName(
    "TEAM LEADER PEMELIHARAAN MESIN UBP CLG",
    {
      name: "TEAM LEADER PEMELIHARAAN MESIN UBP CLG",
      bidangId: harMecBidang.id,
      levelOrder: 2,
    }
  );

  const soHarBop = await ensurePositionByName(
    "SENIOR OFFICER ENJINIRING BOP UBP CLG",
    {
      name: "SENIOR OFFICER ENJINIRING BOP UBP CLG",
      bidangId: harBopBidang.id,
      levelOrder: 1,
    }
  );

  const officerBop = await ensurePositionByName("OFFICER BOP", {
    name: "OFFICER BOP",
    bidangId: harBopBidang.id,
    levelOrder: 2,
  });

  const tlBop = await ensurePositionByName(
    "TEAM LEADER PEMELIHARAAN MESIN BOP, BENGKEL DAN TOOLS UBP CLG",
    {
      name: "TEAM LEADER PEMELIHARAAN MESIN BOP, BENGKEL DAN TOOLS UBP CLG",
      bidangId: harBopBidang.id,
      levelOrder: 2,
    }
  );

  const soK3 = await ensurePositionByName(
    "SENIOR OFFICER ENJINIRING KIMIA, K3 DAN LINGKUNGAN UBP CLG",
    {
      name: "SENIOR OFFICER ENJINIRING KIMIA, K3 DAN LINGKUNGAN UBP CLG",
      bidangId: k3Bidang.id,
      levelOrder: 1,
    }
  );

  const officerK3 = await ensurePositionByName("OFFICER K3 UBP CLG", {
    name: "OFFICER K3 UBP CLG",
    bidangId: k3Bidang.id,
    levelOrder: 2,
  });

  const soHarIns = await ensurePositionByName(
    "SENIOR OFFICER ENJINIRING KONTROL DAN INSTRUMEN UBP CLG",
    {
      name: "SENIOR OFFICER ENJINIRING KONTROL DAN INSTRUMEN UBP CLG",
      bidangId: harInsBidang.id,
      levelOrder: 1,
    }
  );

  const tlHarIns = await ensurePositionByName(
    "TEAM LEADER PEMELIHARAAN KONTROL DAN INSTRUMEN UNIT DAN BOP UBP CLG",
    {
      name: "TEAM LEADER PEMELIHARAAN KONTROL DAN INSTRUMEN UNIT DAN BOP UBP CLG",
      bidangId: harInsBidang.id,
      levelOrder: 2,
    }
  );

  const asmanUmum = await ensurePositionByName(
    "ASSISTANT MANAGER UMUM UBP CLG",
    {
      name: "ASSISTANT MANAGER UMUM UBP CLG",
      bidangId: umumBidang.id,
      levelOrder: 1,
    }
  );

  const officerUmum = await ensurePositionByName("OFFICER UMUM", {
    name: "OFFICER UMUM",
    bidangId: umumBidang.id,
    levelOrder: 2,
  });

  const asmanOutage = await ensurePositionByName(
    "ASSISTANT MANAGER PERENCANAAN DAN PENGENDALIAN PEMELIHARAAN DAN INVENTORY UBP CLG",
    {
      name: "ASSISTANT MANAGER PERENCANAAN DAN PENGENDALIAN PEMELIHARAAN DAN INVENTORY UBP CLG",
      bidangId: outageBidang.id,
      levelOrder: 3,
    }
  );

  const asmanHarLis = await ensurePositionByName(
    "ASSISTANT MANAGER PEMELIHARAAN LISTRIK, KONTROL DAN INSTRUMEN UBP CLG",
    {
      name: "ASSISTANT MANAGER PEMELIHARAAN LISTRIK, KONTROL DAN INSTRUMEN UBP CLG",
      bidangId: harLisBidang.id,
      levelOrder: 3,
    }
  );

  const asmanHarMec = await ensurePositionByName(
    "ASSISTANT MANAGER PEMELIHARAAN MESIN UBP CLG",
    {
      name: "ASSISTANT MANAGER PEMELIHARAAN MESIN UBP CLG",
      bidangId: harMecBidang.id,
      levelOrder: 3,
    }
  );

  const asmanHarBop = await ensurePositionByName(
    "ASSISTANT MANAGER PEMELIHARAAN MESIN UBP CLG",
    {
      name: "ASSISTANT MANAGER PEMELIHARAAN MESIN UBP CLG",
      bidangId: harBopBidang.id,
      levelOrder: 3,
    }
  );

  const asmanK3 = await ensurePositionByName(
    "ASSISTANT MANAGER K3 DAN LINGKUNGAN UBP CLG",
    {
      name: "ASSISTANT MANAGER K3 DAN LINGKUNGAN UBP CLG",
      bidangId: k3Bidang.id,
      levelOrder: 3,
    }
  );

  const madm = await ensurePositionByName("MANAGER ADMINISTRASI UBP CLG", {
    name: "MANAGER ADMINISTRASI UBP CLG",
    bidangId: umumBidang.id,
    levelOrder: 4,
  });

  const managerPemeliharaan = await ensurePositionByName(
    "MANAGER PEMELIHARAAN UBP CLG",
    {
      name: "MANAGER PEMELIHARAAN UBP CLG",
      bidangId: outageBidang.id,
      levelOrder: 5,
    }
  );

  const asmanLim = await ensurePositionByName(
    "ASSISTANT MANAGER LIM LIFE CYCLE MANAGEMENT, INVESTASI DAN MANAJEMEN RISIKO UBP CLG",
    {
      name: "ASSISTANT MANAGER LIM LIFE CYCLE MANAGEMENT, INVESTASI DAN MANAJEMEN RISIKO UBP CLG",
      isGlobal: true,
      levelOrder: 4,
    }
  );

  const meng = await ensurePositionByName("MANAGER ENJINIRING UBP CLG", {
    name: "MANAGER ENJINIRING UBP CLG",
    isGlobal: true,
    levelOrder: 6,
  });

  const pengadaan = await ensurePositionByName(
    "ASSISTANT MANAGER PENGADAAN BARANG DAN JASA UBP CLG",
    {
      name: "ASSISTANT MANAGER PENGADAAN BARANG DAN JASA UBP CLG",
      isGlobal: true,
      levelOrder: 7,
    }
  );

  console.log("Positions seeded");

  const mappings = [
    { positionId: soBoiler.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: officerOutage.id, roleNames: ["CREATOR", "EDITOR"] },

    { positionId: soHarLis.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: tlHarLis.id, roleNames: ["CREATOR", "EDITOR"] },

    { positionId: soHarMec.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: soTurbineMesin.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: tlHarMec.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: tlMesin.id, roleNames: ["CREATOR", "EDITOR"] },

    { positionId: soHarBop.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: officerBop.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: tlBop.id, roleNames: ["CREATOR", "EDITOR"] },

    { positionId: soK3.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: officerK3.id, roleNames: ["CREATOR", "EDITOR"] },

    { positionId: soHarIns.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: tlHarIns.id, roleNames: ["CREATOR", "EDITOR"] },

    { positionId: asmanUmum.id, roleNames: ["CREATOR", "EDITOR"] },
    { positionId: officerUmum.id, roleNames: ["CREATOR", "EDITOR"] },

    { positionId: asmanOutage.id, roleNames: ["APPROVAL_1", "EDITOR"] },
    { positionId: asmanHarLis.id, roleNames: ["APPROVAL_1", "EDITOR"] },
    { positionId: asmanHarMec.id, roleNames: ["APPROVAL_1", "EDITOR"] },
    { positionId: asmanHarBop.id, roleNames: ["APPROVAL_1", "EDITOR"] },
    { positionId: asmanK3.id, roleNames: ["APPROVAL_1", "EDITOR"] },

    // Approval 1 for Umum, Approval 2 for technical bidang.
    {
      positionId: asmanLim.id,
      roleNames: ["APPROVAL_1", "APPROVAL_2", "EDITOR", "REVISE", "EXPORT"],
    },

    { positionId: managerPemeliharaan.id, roleNames: ["APPROVAL_3", "REVISE"] },

    { positionId: madm.id, roleNames: ["APPROVAL_2", "REVISE"] },

    {
      positionId: meng.id,
      roleNames: ["APPROVAL_3", "APPROVAL_4", "REVISE", "EXPORT"],
    },

    {
      positionId: pengadaan.id,
      roleNames: ["APPROVAL_4", "REVISE", "EXPORT"],
    },

    { positionId: superAdminPosition.id, roleNames: ["SUPER_ADMIN"] },
  ];

  for (const map of mappings) {
    for (const roleName of map.roleNames) {
      const role = roles[roleName];
      await prisma.positionRole.upsert({
        where: {
          positionId_roleId: {
            positionId: map.positionId,
            roleId: role.id,
          },
        },
        update: {},
        create: {
          positionId: map.positionId,
          roleId: role.id,
        },
      });
    }
  }
  console.log("PositionRoles seeded");

  const outageWorkflow = await prisma.workflow.upsert({
    where: { bidangId: outageBidang.id },
    update: {},
    create: {
      name: "Workflow TOR Bidang Outage",
      bidangId: outageBidang.id,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: outageWorkflow.id,
        stepNumber: 1,
      },
    },
    update: {},
    create: {
      workflowId: outageWorkflow.id,
      stepNumber: 1,
      label: "Approval 1 (Asman Outage)",
      positionId: asmanOutage.id,
      statusStage: "APPROVAL_1",
      canRevise: true,
      revisionTargetStep: 0,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: outageWorkflow.id,
        stepNumber: 2,
      },
    },
    update: {},
    create: {
      workflowId: outageWorkflow.id,
      stepNumber: 2,
      label: "Approval 2 (Asman Lim)",
      positionId: asmanLim.id,
      statusStage: "APPROVAL_2",
      canRevise: true,
      revisionTargetStep: 0,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: outageWorkflow.id,
        stepNumber: 3,
      },
    },
    update: {},
    create: {
      workflowId: outageWorkflow.id,
      stepNumber: 3,
      label: "Approval 3 (Manager Pemeliharaan)",
      positionId: managerPemeliharaan.id,
      statusStage: "APPROVAL_3",
      canRevise: true,
      revisionTargetStep: 0,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: outageWorkflow.id,
        stepNumber: 4,
      },
    },
    update: {},
    create: {
      workflowId: outageWorkflow.id,
      stepNumber: 4,
      label: "Approval 4 (Manager Enjiniring)",
      positionId: meng.id,
      statusStage: "APPROVAL_4",
      canRevise: true,
      revisionTargetStep: 0,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: outageWorkflow.id,
        stepNumber: 5,
      },
    },
    update: {},
    create: {
      workflowId: outageWorkflow.id,
      stepNumber: 5,
      label: "Approval 4.1 (Pengadaan)",
      positionId: pengadaan.id,
      statusStage: "APPROVAL_4_1",
      canRevise: true,
      revisionTargetStep: 0,
      isLastStep: true,
    },
  });

  console.log("Workflow for Outage seeded");

  async function seedStandardWorkflow({
    bidang,
    name,
    asmanPosition,
  }) {
    const wf = await prisma.workflow.upsert({
      where: { bidangId: bidang.id },
      update: {},
      create: {
        name,
        bidangId: bidang.id,
      },
    });

    await prisma.workflowStep.upsert({
      where: {
        workflowId_stepNumber: {
          workflowId: wf.id,
          stepNumber: 1,
        },
      },
      update: {},
      create: {
        workflowId: wf.id,
        stepNumber: 1,
        label: "Approval 1 (Asman Bidang)",
        positionId: asmanPosition.id,
        statusStage: "APPROVAL_1",
        canRevise: true,
        revisionTargetStep: 0,
      },
    });

    await prisma.workflowStep.upsert({
      where: {
        workflowId_stepNumber: {
          workflowId: wf.id,
          stepNumber: 2,
        },
      },
      update: {},
      create: {
        workflowId: wf.id,
        stepNumber: 2,
        label: "Approval 2 (Asman Lim)",
        positionId: asmanLim.id,
        statusStage: "APPROVAL_2",
        canRevise: true,
        revisionTargetStep: 0,
      },
    });

    await prisma.workflowStep.upsert({
      where: {
        workflowId_stepNumber: {
          workflowId: wf.id,
          stepNumber: 3,
        },
      },
      update: {},
      create: {
        workflowId: wf.id,
        stepNumber: 3,
        label: "Approval 3 (Manager Enjiniring)",
        positionId: meng.id,
        statusStage: "APPROVAL_3",
        canRevise: true,
        revisionTargetStep: 0,
      },
    });

    await prisma.workflowStep.upsert({
      where: {
        workflowId_stepNumber: {
          workflowId: wf.id,
          stepNumber: 4,
        },
      },
      update: {},
      create: {
        workflowId: wf.id,
        stepNumber: 4,
        label: "Approval 4 (Pengadaan)",
        positionId: pengadaan.id,
        statusStage: "APPROVAL_4",
        canRevise: true,
        revisionTargetStep: 0,
        isLastStep: true,
      },
    });

    return wf;
  }

  await seedStandardWorkflow({
    bidang: harLisBidang,
    name: "Workflow TOR Bidang Pemeliharaan Listrik",
    asmanPosition: asmanHarLis,
  });
  console.log("Workflow for HAR Listrik seeded");

  await seedStandardWorkflow({
    bidang: harMecBidang,
    name: "Workflow TOR Bidang Pemeliharaan Mesin",
    asmanPosition: asmanHarMec,
  });
  console.log("Workflow for HAR MEC seeded");

  await seedStandardWorkflow({
    bidang: harBopBidang,
    name: "Workflow TOR Bidang Pemeliharaan BOP",
    asmanPosition: asmanHarBop,
  });
  console.log("Workflow for HAR BOP seeded");

  await seedStandardWorkflow({
    bidang: k3Bidang,
    name: "Workflow TOR Bidang K3",
    asmanPosition: asmanK3,
  });
  console.log("Workflow for K3 seeded");

  await seedStandardWorkflow({
    bidang: harInsBidang,
    name: "Workflow TOR Bidang Pemeliharaan Instrumen",
    asmanPosition: asmanHarLis, // Asman Listrik holds Approval 1 for Instrumen.
  });
  console.log("Workflow for HAR Instrumen seeded");

  const umumWorkflow = await prisma.workflow.upsert({
    where: { bidangId: umumBidang.id },
    update: {},
    create: {
      name: "Workflow TOR Bidang Umum",
      bidangId: umumBidang.id,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: umumWorkflow.id,
        stepNumber: 1,
      },
    },
    update: {},
    create: {
      workflowId: umumWorkflow.id,
      stepNumber: 1,
      label: "Approval 1 (Asman Lim)",
      positionId: asmanLim.id,
      statusStage: "APPROVAL_1",
      canRevise: true,
      revisionTargetStep: 0,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: umumWorkflow.id,
        stepNumber: 2,
      },
    },
    update: {},
    create: {
      workflowId: umumWorkflow.id,
      stepNumber: 2,
      label: "Approval 2 (Manager Administrasi)",
      positionId: madm.id,
      statusStage: "APPROVAL_2",
      canRevise: true,
      revisionTargetStep: 0,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: umumWorkflow.id,
        stepNumber: 3,
      },
    },
    update: {},
    create: {
      workflowId: umumWorkflow.id,
      stepNumber: 3,
      label: "Approval 3 (Manager Enjiniring)",
      positionId: meng.id,
      statusStage: "APPROVAL_3",
      canRevise: true,
      revisionTargetStep: 0,
    },
  });

  await prisma.workflowStep.upsert({
    where: {
      workflowId_stepNumber: {
        workflowId: umumWorkflow.id,
        stepNumber: 4,
      },
    },
    update: {},
    create: {
      workflowId: umumWorkflow.id,
      stepNumber: 4,
      label: "Approval 4 (Pengadaan)",
      positionId: pengadaan.id,
      statusStage: "APPROVAL_4",
      canRevise: true,
      revisionTargetStep: 0,
      isLastStep: true,
    },
  });

  console.log("Workflow for Umum seeded");

  const superAdminPassword = await bcrypt.hash("superadmin123", 10);
  const officerPassword = await bcrypt.hash("officer123", 10);

  const superAdminUser = await prisma.user.upsert({
    where: { email: "superadmin@tor.local" },
    update: {
      passwordHash: superAdminPassword,
      username: "admin",
    },
    create: {
      name: "Super Admin",
      username: "admin",
      email: "superadmin@tor.local",
      passwordHash: superAdminPassword,
      positionId: superAdminPosition.id,
      isSuperAdmin: true,
    },
  });

  const officerUser = await prisma.user.upsert({
    where: { email: "officer.outage@tor.local" },
    update: {
      passwordHash: officerPassword,
      username: "officer.outage",
    },
    create: {
      name: "Officer Outage Demo",
      username: "officer.outage",
      email: "officer.outage@tor.local",
      passwordHash: officerPassword,
      positionId: officerOutage.id,
      isSuperAdmin: false,
    },
  });

  const asmanHarLisPassword = await bcrypt.hash("asman123", 10);
  const user11 = await prisma.user.upsert({
    where: { email: "asman.harlis@tor.local" },
    update: {
      passwordHash: asmanHarLisPassword,
      username: "asman.harlis",
    },
    create: {
      name: "SYAHRIAL NURUL HUDA",
      username: "asman.harlis",
      email: "asman.harlis@tor.local",
      passwordHash: asmanHarLisPassword,
      positionId: asmanHarLis.id,
      isSuperAdmin: false,
    },
  });

  const asmanHarMecPassword = await bcrypt.hash("asman123", 10);
  const user12 = await prisma.user.upsert({
    where: { email: "asman.harmec@tor.local" },
    update: {
      passwordHash: asmanHarMecPassword,
      username: "asman.harmec",
    },
    create: {
      name: "YUNARKO",
      username: "asman.harmec",
      email: "asman.harmec@tor.local",
      passwordHash: asmanHarMecPassword,
      positionId: asmanHarMec.id,
      isSuperAdmin: false,
    },
  });

  console.log("Users seeded:");
  console.log("  Super Admin:", superAdminUser.email, "| username:", superAdminUser.username);
  console.log("  Officer Outage:", officerUser.email, "| username:", officerUser.username);
  console.log("  User #11 (Asman HAR Listrik):", user11.email, "| username:", user11.username);
  console.log("  User #12 (Asman HAR Mekanik):", user12.email, "| username:", user12.username);

  console.log("\n🌱 Seeding Cross-Bidang Access...");

  await prisma.positionBidangAccess.upsert({
    where: {
      positionId_bidangId: {
        positionId: asmanHarLis.id,
        bidangId: harLisBidang.id,
      },
    },
    create: {
      positionId: asmanHarLis.id,
      bidangId: harLisBidang.id,
    },
    update: {},
  });
  console.log(`  ✓ User #11 can access: ${harLisBidang.name}`);

  await prisma.positionBidangAccess.upsert({
    where: {
      positionId_bidangId: {
        positionId: asmanHarLis.id,
        bidangId: harInsBidang.id,
      },
    },
    create: {
      positionId: asmanHarLis.id,
      bidangId: harInsBidang.id,
    },
    update: {},
  });
  console.log(`  ✓ User #11 can access: ${harInsBidang.name}`);

  await prisma.positionBidangAccess.upsert({
    where: {
      positionId_bidangId: {
        positionId: asmanHarMec.id,
        bidangId: harMecBidang.id,
      },
    },
    create: {
      positionId: asmanHarMec.id,
      bidangId: harMecBidang.id,
    },
    update: {},
  });
  console.log(`  ✓ User #12 can access: ${harMecBidang.name}`);

  await prisma.positionBidangAccess.upsert({
    where: {
      positionId_bidangId: {
        positionId: asmanHarMec.id,
        bidangId: harBopBidang.id,
      },
    },
    create: {
      positionId: asmanHarMec.id,
      bidangId: harBopBidang.id,
    },
    update: {},
  });
  console.log(`  ✓ User #12 can access: ${harBopBidang.name}`);

  console.log("✅ Cross-Bidang Access seeded successfully!\n");

  console.log("Seeding Lampiran Templates...");

  const templates = [
    {
      name: "Arrester",
      description: "Lightning Arrester Template",
      technicalParticulars: [
        { id: "1", specification: "Rated Voltage", ownerRequest: "20 kV", vendorProposed: "" },
        { id: "2", specification: "Lightning Impulse Protection Level", ownerRequest: "≤ 75 kV", vendorProposed: "" },
        { id: "3", specification: "Switching Impulse Protection Level", ownerRequest: "≤ 60 kV", vendorProposed: "" },
        { id: "4", specification: "Nominal Discharge Current", ownerRequest: "10 kA", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "Visual Inspection", testingMethod: "Visual", standardTestReference: "IEC 60099-4", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "No visible damage" },
        { id: "2", testingItem: "High Voltage Test", testingMethod: "Applied Voltage", standardTestReference: "IEC 60099-4", testedBy: "Lab", witnessBy: "Owner", acceptanceCriteria: "Pass without flashover" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Test Certificate", documentType: "Original" },
        { id: "2", documentRequirement: "Operation Manual", documentType: "Hardcopy & Softcopy" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "Arrester", performanceParameter: "Protection Level", baselineParameter: "≤ 75 kV", verificationMethod: "Factory Test", remedialMeasure: "Replacement" },
      ],
    },
    {
      name: "AVR",
      description: "Automatic Voltage Regulator Template",
      technicalParticulars: [
        { id: "1", specification: "Input Voltage Range", ownerRequest: "380-480 VAC", vendorProposed: "" },
        { id: "2", specification: "Output Voltage", ownerRequest: "400 VAC ± 1%", vendorProposed: "" },
        { id: "3", specification: "Frequency", ownerRequest: "50/60 Hz", vendorProposed: "" },
        { id: "4", specification: "Response Time", ownerRequest: "< 40 ms", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "Voltage Regulation Test", testingMethod: "Input Variation", standardTestReference: "IEC 62040", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "±1% accuracy" },
        { id: "2", testingItem: "Load Test", testingMethod: "Full Load", standardTestReference: "IEC 62040", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "Stable output" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Test Report", documentType: "Original" },
        { id: "2", documentRequirement: "Wiring Diagram", documentType: "As-Built" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "AVR", performanceParameter: "Voltage Accuracy", baselineParameter: "±1%", verificationMethod: "Load Test", remedialMeasure: "Calibration/Replacement" },
      ],
    },
    {
      name: "Battery",
      description: "Battery System Template",
      technicalParticulars: [
        { id: "1", specification: "Type", ownerRequest: "VRLA/Flooded", vendorProposed: "" },
        { id: "2", specification: "Nominal Voltage", ownerRequest: "110 VDC", vendorProposed: "" },
        { id: "3", specification: "Capacity", ownerRequest: "200 Ah @ 8hr rate", vendorProposed: "" },
        { id: "4", specification: "Design Life", ownerRequest: "≥ 10 years", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "Capacity Test", testingMethod: "Discharge Test", standardTestReference: "IEEE 450", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "≥ 100% rated capacity" },
        { id: "2", testingItem: "Internal Resistance", testingMethod: "Ohmic Test", standardTestReference: "IEEE 1188", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "Within spec" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Capacity Test Report", documentType: "Original" },
        { id: "2", documentRequirement: "Maintenance Manual", documentType: "Hardcopy" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "Battery", performanceParameter: "Backup Time", baselineParameter: "8 hours @ rated load", verificationMethod: "Discharge Test", remedialMeasure: "Cell Replacement" },
      ],
    },
    {
      name: "MTU Peralatan Tegangan Tinggi",
      description: "High Voltage Equipment Template",
      technicalParticulars: [
        { id: "1", specification: "Rated Voltage", ownerRequest: "150 kV", vendorProposed: "" },
        { id: "2", specification: "BIL", ownerRequest: "650 kV", vendorProposed: "" },
        { id: "3", specification: "Rated Current", ownerRequest: "1250 A", vendorProposed: "" },
        { id: "4", specification: "Insulation Level", ownerRequest: "Class II", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "Dielectric Test", testingMethod: "AC Withstand", standardTestReference: "IEC 62271", testedBy: "Lab", witnessBy: "Owner", acceptanceCriteria: "No breakdown" },
        { id: "2", testingItem: "Partial Discharge", testingMethod: "PD Measurement", standardTestReference: "IEC 60270", testedBy: "Lab", witnessBy: "Owner", acceptanceCriteria: "< 10 pC" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Type Test Report", documentType: "Certified Copy" },
        { id: "2", documentRequirement: "Installation Manual", documentType: "Hardcopy & Softcopy" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "HV Equipment", performanceParameter: "Insulation Resistance", baselineParameter: "> 1000 MΩ", verificationMethod: "Megger Test", remedialMeasure: "Repair/Replacement" },
      ],
    },
    {
      name: "MV Induction Motor",
      description: "Medium Voltage Induction Motor Template",
      technicalParticulars: [
        { id: "1", specification: "Rated Power", ownerRequest: "500 kW", vendorProposed: "" },
        { id: "2", specification: "Voltage", ownerRequest: "6.6 kV", vendorProposed: "" },
        { id: "3", specification: "Speed", ownerRequest: "1480 rpm", vendorProposed: "" },
        { id: "4", specification: "Efficiency", ownerRequest: "≥ 95%", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "No Load Test", testingMethod: "Voltage Application", standardTestReference: "IEC 60034", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "Current < 30% rated" },
        { id: "2", testingItem: "Full Load Test", testingMethod: "Dynamometer", standardTestReference: "IEC 60034", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "Efficiency ≥ 95%" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Test Certificate", documentType: "Original" },
        { id: "2", documentRequirement: "Nameplate Photo", documentType: "Softcopy" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "MV Motor", performanceParameter: "Efficiency", baselineParameter: "≥ 95%", verificationMethod: "Load Test", remedialMeasure: "Rewind/Replacement" },
      ],
    },
    {
      name: "Oil Power Transformer",
      description: "Oil Power Transformer Template",
      technicalParticulars: [
        { id: "1", specification: "Rated Capacity", ownerRequest: "50 MVA", vendorProposed: "" },
        { id: "2", specification: "Voltage Ratio", ownerRequest: "150/20 kV", vendorProposed: "" },
        { id: "3", specification: "Cooling Type", ownerRequest: "ONAN/ONAF", vendorProposed: "" },
        { id: "4", specification: "Impedance", ownerRequest: "12% ± 10%", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "Winding Resistance", testingMethod: "DC Resistance", standardTestReference: "IEC 60076", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "Within tolerance" },
        { id: "2", testingItem: "Oil Breakdown", testingMethod: "Dielectric Test", standardTestReference: "IEC 60156", testedBy: "Lab", witnessBy: "Owner", acceptanceCriteria: "> 70 kV" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Routine Test Report", documentType: "Original" },
        { id: "2", documentRequirement: "Oil Analysis Report", documentType: "Original" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "Transformer", performanceParameter: "Temperature Rise", baselineParameter: "< 65°C", verificationMethod: "Heat Run Test", remedialMeasure: "Cooling Enhancement" },
      ],
    },
    {
      name: "Power Kabel",
      description: "Power Cable Template",
      technicalParticulars: [
        { id: "1", specification: "Type", ownerRequest: "XLPE Insulated", vendorProposed: "" },
        { id: "2", specification: "Voltage Rating", ownerRequest: "20 kV", vendorProposed: "" },
        { id: "3", specification: "Conductor Size", ownerRequest: "240 mm²", vendorProposed: "" },
        { id: "4", specification: "Number of Cores", ownerRequest: "3C", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "High Voltage Test", testingMethod: "AC Withstand", standardTestReference: "IEC 60502", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "No breakdown" },
        { id: "2", testingItem: "Partial Discharge", testingMethod: "PD Test", standardTestReference: "IEC 60885", testedBy: "Lab", witnessBy: "Owner", acceptanceCriteria: "< 5 pC" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Type Test Certificate", documentType: "Certified Copy" },
        { id: "2", documentRequirement: "Cable Drum Photo", documentType: "Softcopy" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "Cable", performanceParameter: "Insulation Resistance", baselineParameter: "> 100 MΩ·km", verificationMethod: "IR Test", remedialMeasure: "Replacement" },
      ],
    },
    {
      name: "Relay Proteksi",
      description: "Protection Relay Template",
      technicalParticulars: [
        { id: "1", specification: "Type", ownerRequest: "Numerical/Microprocessor", vendorProposed: "" },
        { id: "2", specification: "Functions", ownerRequest: "ANSI 50/51/87", vendorProposed: "" },
        { id: "3", specification: "CT Input", ownerRequest: "1A / 5A", vendorProposed: "" },
        { id: "4", specification: "Communication", ownerRequest: "IEC 61850", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "Function Test", testingMethod: "Secondary Injection", standardTestReference: "IEC 60255", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "All functions OK" },
        { id: "2", testingItem: "Communication Test", testingMethod: "Protocol Test", standardTestReference: "IEC 61850", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "Data transfer OK" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Setting Calculation", documentType: "Hardcopy & Softcopy" },
        { id: "2", documentRequirement: "Test Report", documentType: "Original" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "Relay", performanceParameter: "Accuracy", baselineParameter: "± 5%", verificationMethod: "Injection Test", remedialMeasure: "Recalibration" },
      ],
    },
    {
      name: "UPS",
      description: "Uninterruptible Power Supply Template",
      technicalParticulars: [
        { id: "1", specification: "Capacity", ownerRequest: "100 kVA", vendorProposed: "" },
        { id: "2", specification: "Topology", ownerRequest: "Online Double Conversion", vendorProposed: "" },
        { id: "3", specification: "Input Voltage", ownerRequest: "380-480 VAC", vendorProposed: "" },
        { id: "4", specification: "Backup Time", ownerRequest: "30 minutes @ full load", vendorProposed: "" },
      ],
      inspectionTestingPlans: [
        { id: "1", testingItem: "Load Bank Test", testingMethod: "Resistive Load", standardTestReference: "IEC 62040", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "100% load sustained" },
        { id: "2", testingItem: "Battery Backup Test", testingMethod: "Discharge Test", standardTestReference: "IEEE 1184", testedBy: "Vendor", witnessBy: "Owner", acceptanceCriteria: "≥ 30 min backup" },
      ],
      documentRequestSheets: [
        { id: "1", documentRequirement: "Load Test Report", documentType: "Original" },
        { id: "2", documentRequirement: "Single Line Diagram", documentType: "As-Built" },
      ],
      performanceGuarantees: [
        { id: "1", plantItem: "UPS", performanceParameter: "Output Voltage THD", baselineParameter: "< 3%", verificationMethod: "Power Analyzer", remedialMeasure: "Filter Adjustment" },
      ],
    },
  ];

  for (const template of templates) {
    await prisma.lampiranTemplate.upsert({
      where: { name: template.name },
      update: {
        description: template.description,
        technicalParticulars: template.technicalParticulars,
        inspectionTestingPlans: template.inspectionTestingPlans,
        documentRequestSheets: template.documentRequestSheets,
        performanceGuarantees: template.performanceGuarantees,
      },
      create: template,
    });
    console.log(`  ✓ Template: ${template.name}`);
  }

  console.log("✅ Lampiran Templates seeded successfully!\n");

  console.log("Seeding done ✅");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    prisma.$disconnect();
  });
