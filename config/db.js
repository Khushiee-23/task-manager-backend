const mongoose = require('mongoose');

const connectDB = async() => {
    try {
        await mongoose.connect(process.env.MONGODB_URI)
            .then(() => console.log('✅ MongoDB connected'))
            .catch((err) => {
                console.error('❌ MongoDB error:', err);
                process.exit(1);
            });
    } catch (error) {
        console.error(`Error: ${error.message}`);
        process.exit(1);
    }
};

module.exports = connectDB;