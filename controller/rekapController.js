const Transaksi = require('../models/transaksiModel.js');
const TransaksiDetail = require('../models/transaksiDetailModel.js');
const db = require('../config/database.js');
const Barang = require('../models/barangModel.js');
const Kategori = require('../models/kategoriModel.js');
const { Sequelize, Op } = require("sequelize");
const User = require('../models/userModel.js');
const moment = require('moment-timezone');

exports.getRekap = async(req, res) => {
    try {
        const { startDate, endDate, filterBy } = req.query;
        if (!startDate || !endDate || !filterBy) {
            return res.status(400).json({
                success: false,
                message: 'Parameter startDate, endDate, dan filterBy wajib diisi'
            });
        }
        let dateFilter = {};
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        dateFilter = {
            tanggal: {
                [Op.between]: [start, end]
            }
        };

    

        const transaksiDetails = await TransaksiDetail.findAll({
            include: [
                {
                    model: Transaksi,
                    where: {
        ...dateFilter,
        status_pembayaran: 'settlement' 
    },
                    attributes: ['uuid', 'tanggal', 'totaljual', 'pembayaran', 'status_pembayaran'],
                    required: true
                },
                {
                    model: Barang,
                    attributes: ['uuid', 'namabarang', 'harga'],
                    include: [{
                        model: Kategori,
                        attributes: ['namakategori']
                    }]
                }
            ],
            order: [
                [Transaksi, 'tanggal', 'ASC']
            ]
        });
        let groupedData = {};
        const formatDateKey = (date, type) => {
            const d = new Date(date);
            if (type === 'day') {
                return d.toISOString().split('T')[0]; 
            } else if (type === 'week') {
                const year = d.getFullYear();
                const week = getWeekNumber(d);
                return `${year}-W${week.toString().padStart(2, '0')}`;
            } else if (type === 'month') {
                const year = d.getFullYear();
                const month = (d.getMonth() + 1).toString().padStart(2, '0');
                return `${year}-${month}`;
            }
        };

        transaksiDetails.forEach(detail => {
            const transaksiDate = detail.Transaksi.tanggal;
            const key = formatDateKey(transaksiDate, filterBy);
            
            if (!groupedData[key]) {
                groupedData[key] = {
                    periode: key,
                    totalJualMurni: 0,
                    totalKeuntungan: 0,
                    totalTransaksi: 0,
                    totalItemTerjual: 0,
                    details: []
                };
            }

            const keuntungan = (detail.Barang.harga) * detail.jumlahbarang;

            groupedData[key].totalJualMurni += detail.harga * detail.jumlahbarang;
            groupedData[key].totalKeuntungan += keuntungan;
            groupedData[key].totalTransaksi += 1;
            groupedData[key].totalItemTerjual += detail.jumlahbarang;
            groupedData[key].details.push({
                idTransaksi: detail.transaksiuuid,
                tanggal: transaksiDate,
                namaBarang: detail.Barang.namabarang,
                // kategori: detail.Barang.Kategori.namakategori,
                 kategori: detail.Barang.Kategori ? detail.Barang.Kategori.namakategori : 'Tidak ada kategori',
                harga: detail.harga,
              
                jumlah: detail.jumlahbarang,
                keuntungan: keuntungan,
                metodePembayaran: detail.Transaksi.pembayaran,
                statusPembayaran: detail.Transaksi.status_pembayaran
            });
        });
        const result = Object.values(groupedData).sort((a, b) => {
            return new Date(a.details[0].tanggal) - new Date(b.details[0].tanggal);
        });

        res.json({
            success: true,
            data: result,
          
            periode: {
                startDate,
                endDate,
                filterBy
            }
        });

    } catch (error) {
        console.error('Error in getRekap:', error);
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan server',
            error: error.message
        });
    }
};
function getWeekNumber(d) {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNo;
}


exports.rekapHarianUser = async (req, res) => {
  try {
    const tanggal = req.query.tanggal || undefined;
    
    if (tanggal && !moment(tanggal, 'YYYY-MM-DD', true).isValid()) {
      return res.status(400).json({ message: 'Format tanggal tidak valid, gunakan YYYY-MM-DD' });
    }
    const startOfDay = moment.tz(tanggal, 'Asia/Jakarta').startOf('day');
    const endOfDay = moment.tz(tanggal, 'Asia/Jakarta').endOf('day');

    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: 'Anda tidak login' });
    }

    const transaksi = await Transaksi.findAll({
      where: {
        useruuid: user.uuid,
        tanggal: tanggal
      },
      include: [
        {
          model: TransaksiDetail,
          required: false,
          include: [
            {
              model: Barang,
              attributes: ['namabarang', 'harga'],
            },
          ],
        },
        {
          model: User,
          attributes: ['uuid', 'username', 'role'],
    
        },
      ],
    });

    console.log('Query Parameters:', {
      useruuid: user.uuid,
      startOfDay: startOfDay.format('YYYY-MM-DD HH:mm:ss'),
      endOfDay: endOfDay.format('YYYY-MM-DD HH:mm:ss'),
      requestedDate: tanggal
    });

    if (!transaksi || transaksi.length === 0) {
      return res.status(404).json({ message: 'Transaksi tidak ditemukan' });
    }
    const transaksiSuccess = transaksi.filter(trans => trans.status_pembayaran === 'settlement');
    const transaksiPending = transaksi.filter(trans => trans.status_pembayaran === 'pending');
    const transaksiCashSuccess = transaksiSuccess.filter(trans => trans.pembayaran === 'cash');
    const transaksiCashPending = transaksiPending.filter(trans => trans.pembayaran === 'cash');

    const calculateTotal = (transactions) => {
      return transactions.reduce((acc, trans) => acc + parseFloat(trans.totaljual || 0), 0);
    };

    const totalPenjualanSuccess = calculateTotal(transaksiSuccess);
    const totalPenjualanPending = calculateTotal(transaksiPending);
    const totalPenjualanCashSuccess = calculateTotal(transaksiCashSuccess);
    const totalPenjualanCashPending = calculateTotal(transaksiCashPending);

    res.status(200).json({
      status: 200,
      message: 'Data rekap harian berhasil diambil',
      totalPenjualanSuccess,
      totalPenjualanPending,
      totalPenjualanCashSuccess,
      totalPenjualanCashPending,
      data: {
        transaksiSuccess,
        transaksiPending,
      },
    });
  } catch (error) {
    console.error('Error in rekapHarianUser:', error.message);
    res.status(500).json({ message: error.message });
  }
};


exports.getTransaksiByUser = async (req, res) => {
  
  try {
    const user = req.user
      const transaksi = await Transaksi.findAll({
          where: { useruuid:user.uuid },
          include: [
              {
                  model: TransaksiDetail,
                  include: [
                      {
                          model: Barang,
                          attributes: ['namabarang', 'harga'],
                      },
                  ],
              },
              {
                  model: User,
                  attributes:['uuid','username','role']
                 
              },
          ],
      });

      if (!transaksi || transaksi.length === 0) {
          return res.status(404).json({ message: "No transactions found for this user" });
      }

      res.status(200).json({
          status: 200,
          message: 'success',
          data: transaksi,
      });
  } catch (error) {
      res.status(500).json({ message: error.message });
  }
};

