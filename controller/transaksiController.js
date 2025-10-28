const Barang = require('../models/barangModel.js'); 
const Kategori = require('../models/kategoriModel.js');
const Transaksi = require('../models/transaksiModel.js');
const TransaksiDetail = require('../models/transaksiDetailModel.js');
const db = require('../config/database.js');

exports.getTransaksi = async(req,res) => {
    try {
        const user = req.user;

        if (!user) {
            return res.status(401).json({
                status: false,
                message: "Silahkan login terlebih dahulu"
            });
        }
        const dataTransaksi = await Transaksi.findAll({
            include: [
                {
                    model: TransaksiDetail,
                    include: [
                        {
                            model: Barang,
                            include:[
                                {
                                    model: Kategori,
                                }
                            ]
                },
                
            ],
           
                }
            ]
        })
        if(!dataTransaksi){
            return res.status(404).json({message:"Data tidak tidak temukan"})
        }
        return res.status(200).json({
            status: 200,
            message: 'success',
            data: dataTransaksi
        })
        
    } catch (error) {
          res.status(500).json({
            message: "Terjadi kesalahan server",
            error: error.message
        }); 
    }
}

exports.getTransaksiByUuid = async (req,res) => {
     const {uuid} = req.params;
    try {
         const user = req.user;

        if (!user) {
            return res.status(401).json({
                status: false,
                message: "Silahkan login terlebih dahulu"
            });
        }

       
        const dataTransaksi = await Transaksi.findOne({
            where: {
                uuid
            },
              include: [
                {
                    model: TransaksiDetail,
                    include: [
                        {
                            model: Barang,
                            include:[
                                {
                                    model: Kategori,
                                }
                            ]
                }
            ],
          
                }
            ]
        
        })
        if(!dataTransaksi){
            return res.status(404).json({message:"Data tidak tidak temukan"})
        }
        return res.status(200).json({
            status: 200,
            message: 'success',
            data: dataTransaksi
        })
    } catch (error) {
         const user = req.user;

        if (!user) {
            return res.status(401).json({
                status: false,
                message: "Silahkan login terlebih dahulu"
            });
        }
    }
}

exports.createTransaksi = async (req,res) => {
     const t = await db.transaction();
       const { pembayaran, items, noted ,namaCustomer } = req.body;
    try {
         const user = req.user;
    if (!user) {
      return res.status(401).json({
        status: false,
        message: "Silahkan login terlebih dahulu",
      });
    }
    if (user.role !== 'kasir') {
      return res.status(403).json({
        status: false,
        message: "Anda tidak memiliki akses untuk melakukan transaksi",
      });
    }
      if (!pembayaran || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        status: false,
        message: "Data tidak lengkap atau format tidak sesuai",
      });
    }
    const barangUuids = items.map((item) => item.baranguuid);
    const barangList = await Barang.findAll({
      where: { uuid: barangUuids },
      attributes: ['uuid', 'namabarang', 'harga'],
    });

    const barangMap = new Map(barangList.map((barang) => [barang.uuid, barang]));
    let totaljual = 0;

    const validatedItems = items.map((item) => {
      const barang = barangMap.get(item.baranguuid);
      if (!barang) {
        throw new Error(`Barang dengan UUID ${item.baranguuid} tidak ditemukan`);
      }
      const total = parseFloat(barang.harga) * item.jumlahbarang;
      totaljual += total;
      return {
        ...item,
        harga: barang.harga,
        total,
      };
    });

    const orderId = `ORDER-${new Date().getTime()}`;
     const transaksi = await Transaksi.create(
      {
        order_id: orderId,
        useruuid: user.uuid,
        totaljual,
        pembayaran,
         noted: noted || null,
         namaCustomer: namaCustomer || null,
        status_pembayaran: pembayaran === 'cash' ? 'settlement' : 'pending',
        tanggal: new Date(),
      },
      { transaction: t }
      
    );
     const transaksiDetails = await Promise.all(
      validatedItems.map((item) =>
        TransaksiDetail.create(
          {
            transaksiuuid: transaksi.uuid,
            baranguuid: item.baranguuid,
            jumlahbarang: item.jumlahbarang,
            harga: item.harga,
            total: item.total,
          },
          { transaction: t }
        )
      )
    );

    let response = {
      status: true,
      message: "Transaksi berhasil dibuat",
      data: {
        transaksi: {
          ...transaksi.toJSON(),
          details: transaksiDetails,
        },
      },
    };
 await t.commit();
    return res.status(201).json(response);
    } catch (error) {
       return res.status(500).json({
      status: false,
      message: error.message,
    });  
    }
}

exports.updateTransaksi = async (req,res) => {
    try {
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                status: false,
                message: "Silahkan login terlebih dahulu"
            });
        }
        const [uuid] = req.params;
        const { pembayaran, items,noted, namaCustomer } = req.body;
  const t = await db.transaction();
   const transaksi = await Transaksi.findByPk(uuid, { transaction: t });

    if (!transaksi) {
      await t.rollback();
      return res.status(404).json({ 
        status: false, 
        message: "Transaksi tidak ditemukan" 
      });
    }
    if (pembayaran) {
      transaksi.pembayaran = pembayaran;
      transaksi.status_pembayaran = pembayaran === 'cash' ? 'settlement' : 'pending';
    }

    if (items && Array.isArray(items) && items.length > 0) {
      const barangUuids = items.map((item) => item.baranguuid);
      const barangList = await Barang.findAll({
        where: { uuid: barangUuids },
        transaction: t
      });

      if (barangList.length !== items.length) {
        await t.rollback();
        return res.status(404).json({ 
          status: false, 
          message: "Beberapa barang tidak ditemukan" 
        });
      }
      const barangMap = new Map(
        barangList.map((barang) => [barang.uuid, barang])
      );

      let totaljual = 0;

      const updatedDetails = items.map((item) => {
        const barang = barangMap.get(item.baranguuid);

        if (!barang) {
          throw new Error(`Barang dengan UUID ${item.baranguuid} tidak ditemukan`);
        }

        const total = parseFloat(barang.harga) * item.jumlahbarang;
        totaljual += total;

        return {
          transaksiuuid: transaksi.uuid,
          baranguuid: item.baranguuid,
          jumlahbarang: item.jumlahbarang,
          pembayaran,
          noted: noted || null ,
          namaCustomer: namaCustomer || null,
          status_pembayaran: pembayaran === 'cash' ? 'settlement' : 'pending',
          harga: barang.harga,
          total
        };
      });
      await TransaksiDetail.destroy({ 
        where: { transaksiuuid: transaksi.uuid },
        transaction: t 
      });
      await TransaksiDetail.bulkCreate(updatedDetails, { transaction: t });
      transaksi.totaljual = totaljual;
    }
    await transaksi.save({ transaction: t });

    await t.commit();
     return res.status(200).json({
      status: true,
      message: "Transaksi berhasil diperbarui",
      data: transaksi
    });
    } catch (error) {
          await t.rollback();
    return res.status(500).json({
      status: false,
      message: error.message
    });
    }
}

exports.deleteTransaksi = async (req,res) => {
    try {
        const [uuid] = req.params;
         const t = await db.transaction(); 
        const user = req.user;
        if (!user) {
            return res.status(401).json({
                status: false,
                message: "Silahkan login terlebih dahulu"
            });
        }
  const transaksi = await Transaksi.findByPk(uuid, { transaction: t });

    if (!transaksi) {
      await t.rollback(); 
      return res.status(404).json({ message: "Transaksi tidak ditemukan" });
    }
    const transaksiDetails = await TransaksiDetail.findAll({
      where: { transaksiuuid: uuid },
      transaction: t
    });
   
    await TransaksiDetail.destroy({ 
      where: { transaksiuuid: uuid }, 
      transaction: t 
    });
    await transaksi.destroy({ transaction: t });

    await t.commit(); 
    return res.status(200).json({
      status: 200,
      message: "Transaksi berhasil dihapus beserta data terkait",
    });

    } catch (error) {
         await t.rollback();
    console.error("Error deleting transaction:", error); 
    return res.status(500).json({ message: error.message });
    }
}