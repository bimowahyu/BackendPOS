const express = require('express');
const db = require('./config/database')
const session = require('express-session');
const SequelizeStore = require('connect-session-sequelize')(session.Store);
const fileUpload = require('express-fileupload');
const cookieParser = require('cookie-parser');
const moment = require('moment-timezone');
const authRoute = require('./route/authRoute')
const barangRoute = require('./route/barangRoute')
const kategoriRoute = require('./route/kategoriRoute')
const userRoute = require('./route/userRoute')
const transaksiRoute = require('./route/transaksiRoute')
const rekapRoute = require('./route/rekapRoute')

const TIMEZONE = "Asia/Jakarta";
const cors = require('cors');

const app = express();

const SESS_SECRET = "qwertysaqdunasndjwnqnkndklawkdwk";

const store = new SequelizeStore({
    db: db
});

// (async() => {
//    await db.sync();
// })();
app.use(cors({
    origin: true,//'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'DELETE','PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

app.use(fileUpload());


app.use((req, res, next) => {
    res.setHeader('Date', moment().tz(TIMEZONE).format('ddd, DD MMM YYYY HH:mm:ss [GMT+0700]'));
    next();
});

app.use(session({
    secret: SESS_SECRET,
    resave: false,
    saveUninitialized: true,
    store: store,
    cookie: {
        secure: false, // Untuk pengujian lokal, gunakan `false`
        httpOnly: true,
        sameSite: 'lax',
    }
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static('public/uploads'));

app.use(authRoute)
app.use(barangRoute)
app.use(kategoriRoute)
app.use(userRoute)
app.use(transaksiRoute)
app.use(rekapRoute)

app.get('/', (req, res) => {
    res.send('berhasil');
});

// store.sync();

app.listen(1210, () => {
  console.log('Server is running on port 1210');
});