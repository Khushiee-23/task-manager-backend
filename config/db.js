const mongoose = require('mongoose');

const connectDB = async() => {
    try {
        const conn = await mongoose.connect(MONGODB_URI)
            .then(() => console.log('✅ MongoDB connected'))
            .catch((err) => console.error('❌ MongoDB error:', err));


        // console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;