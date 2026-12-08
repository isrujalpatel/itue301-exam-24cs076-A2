require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not set in .env');
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding');

  await Doctor.deleteMany({});
  const doctors = await Doctor.insertMany([
    {
      name: 'Dr. Aarav Mehta',
      specialization: 'Cardiology',
      consultationFee: 500,
      isAvailable: true,
    },
    {
      name: 'Dr. Priya Nair',
      specialization: 'Dermatology',
      consultationFee: 600,
      isAvailable: true,
    },
    {
      name: 'Dr. Rohan Kulkarni',
      specialization: 'Orthopedics',
      consultationFee: 750,
      isAvailable: false,
    },
    {
      name: 'Dr. Sneha Desai',
      specialization: 'Pediatrics',
      consultationFee: 400,
      isAvailable: true,
    },
  ]);

  console.log(`Seeded ${doctors.length} doctors (including 1 unavailable).`);

  // Ensure a sample doctor user exists for testing doctor-restricted endpoints
  const doctorEmail = 'doctor@medislot.com';
  const existingDoctorUser = await User.findOne({ email: doctorEmail });
  if (!existingDoctorUser) {
    const hashedPassword = await bcrypt.hash('doctor123', 10);
    await User.create({
      name: 'Dr. Aarav Mehta',
      email: doctorEmail,
      password: hashedPassword,
      phone: '9876543210',
      role: 'doctor',
      doctorProfileId: doctors[0]._id,
    });
    console.log('Seeded sample doctor login: doctor@medislot.com / doctor123');
  } else {
    existingDoctorUser.doctorProfileId = doctors[0]._id;
    await existingDoctorUser.save();
  }

  const adminEmail = 'admin@medislot.com';
  const existingAdminUser = await User.findOne({ email: adminEmail });
  if (!existingAdminUser) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await User.create({
      name: 'MediSlot Admin',
      email: adminEmail,
      password: hashedPassword,
      phone: '9876543211',
      role: 'admin',
    });
    console.log('Seeded sample admin login: admin@medislot.com / admin123');
  }

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
