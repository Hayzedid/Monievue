import axios from 'axios';

const monoClient = axios.create({
  baseURL: process.env.MONO_BASE_URL || 'https://api.withmono.com',
  headers: {
    'mono-sec-key': process.env.MONO_API_KEY,
  },
});

export const getAccountInfo = async (accessToken) => {
  try {
    const response = await monoClient.get('/accounts', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching account info:', error.response?.data || error.message);
    throw error;
  }
};

export const getTransactions = async (accessToken, accountId, options = {}) => {
  try {
    const params = {
      limit: options.limit || 100,
      offset: options.offset || 0,
      ...options,
    };

    const response = await monoClient.get(`/accounts/${accountId}/transactions`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params,
    });

    return response.data;
  } catch (error) {
    console.error('Error fetching transactions:', error.response?.data || error.message);
    throw error;
  }
};

export const getBalance = async (accessToken, accountId) => {
  try {
    const response = await monoClient.get(`/accounts/${accountId}/balance`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching balance:', error.response?.data || error.message);
    throw error;
  }
};

export const getStatement = async (accessToken, accountId, options = {}) => {
  try {
    const params = {
      statementFormat: options.format || 'json',
      ...options,
    };

    const response = await monoClient.get(`/accounts/${accountId}/statement`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params,
    });

    return response.data;
  } catch (error) {
    console.error('Error fetching statement:', error.response?.data || error.message);
    throw error;
  }
};

export const validateToken = async (accessToken) => {
  try {
    const response = await monoClient.get('/accounts', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.status === 200;
  } catch (error) {
    return false;
  }
};
