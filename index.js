require('dotenv').config();
const connectDB = require('./src/config/db');
const app = require('./src/app');

// Connect to Database
// Note: We are using Mongoose as planned. If the user strictly forbids Mongoose, 
// we would need to rewrite this using mongodb native driver. 
// Given the plan was approved with Mongoose, we proceed.
connectDB();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
