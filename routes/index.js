const router = require('express').Router();

router.use('/auth', require('./auth'));
router.use('/categories', require('./categories'));
router.use('/products', require('./products'));
router.use('/orders', require('./orders'));
router.use('/users', require('./users'));
router.use('/coupons', require('./coupons'));
router.use('/reviews', require('./reviews'));
router.use('/stats', require('./stats'));
router.use('/settings', require('./settings'));

module.exports = router;
