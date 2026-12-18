import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || '*',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/glambook',
  jwtSecret: process.env.JWT_SECRET || 'glambook_dev_secret_change_in_production_32chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  payhere: {
    merchantId: process.env.PAYHERE_MERCHANT_ID || '',
    merchantSecret: process.env.PAYHERE_MERCHANT_SECRET || '',
    sandbox: process.env.PAYHERE_SANDBOX !== 'false',
    notifyUrl: process.env.PAYHERE_NOTIFY_URL || 'http://localhost:5000/api/payments/payhere/notify',
    returnUrl: process.env.PAYHERE_RETURN_URL || 'glambook://payment/success',
    cancelUrl: process.env.PAYHERE_CANCEL_URL || 'glambook://payment/cancel',
  },
  expoAccessToken: process.env.EXPO_ACCESS_TOKEN || '',
};
