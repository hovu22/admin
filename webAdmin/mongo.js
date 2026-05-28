require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb+srv://luutruminhnhatne_db_user:minhnhat123@cluster0.mdxuy2q.mongodb.net/?retryWrites=true&w=majority';
const dbName = process.env.MONGODB_DB_NAME || 'webadmin';

async function connect() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  await mongoose.connect(uri, {
    dbName,
    autoIndex: false,
  });
  console.log(`✅ Connected to MongoDB Atlas database '${dbName}'.`);
  return mongoose.connection;
}

module.exports = {
  connect,
  mongoose,
};
