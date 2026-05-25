
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

async function testMoMo() {
    const userId = process.env.MOMO_USER_ID;
    const apiKey = process.env.MOMO_API_KEY;
    const subscriptionKey = process.env.MOMO_SUBSCRIPTION_KEY;
    const baseUrl = 'https://sandbox.momodeveloper.mtn.com';

    console.log('🔧 Config check:');
    console.log('  userId:', userId ? userId.substring(0, 8) + '...' : 'MISSING!');
    console.log('  apiKey:', apiKey ? apiKey.substring(0, 8) + '...' : 'MISSING!');
    console.log('  subscriptionKey:', subscriptionKey ? subscriptionKey.substring(0, 8) + '...' : 'MISSING!');

    if (!userId || !apiKey || !subscriptionKey) {
        console.error('Missing environment variables!');
        return;
    }

    const auth = Buffer.from(`${userId}:${apiKey}`).toString('base64');

    console.log('\n🔑 Getting access token...');
    const tokenRes = await axios.post(
        `${baseUrl}/collection/token/`,
        {},
        {
            headers: {
                Authorization: `Basic ${auth}`,
                'Ocp-Apim-Subscription-Key': subscriptionKey,
            },
        }
    );

    const token = tokenRes.data.access_token;
    console.log('Token obtained');

    const referenceId = uuidv4();

    const payload = {
        amount: '5.00',
        currency: 'EUR',
        externalId: 'test-' + Date.now(),
        payer: {
            partyIdType: 'MSISDN',
            partyId: '46733123450',
        },
        payerMessage: 'Test payment',
        payeeNote: 'Test',
    };

    console.log('\n💰 Sending payment request...');
    console.log('  referenceId:', referenceId);
    console.log('  payload:', JSON.stringify(payload, null, 2));

    await axios.post(
        `${baseUrl}/collection/v1_0/requesttopay`,
        payload,
        {
            headers: {
                Authorization: `Bearer ${token}`,
                'X-Reference-Id': referenceId,
                'X-Target-Environment': 'sandbox',
                'Ocp-Apim-Subscription-Key': subscriptionKey,
                'Content-Type': 'application/json',
            },
        }
    );

    console.log('Request accepted (202)');
    console.log('\n⏳ Waiting 5 seconds...');

    await new Promise(resolve => setTimeout(resolve, 5000));

    console.log('\n🔍 Checking payment status...');
    const statusRes = await axios.get(
        `${baseUrl}/collection/v1_0/requesttopay/${referenceId}`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
                'X-Target-Environment': 'sandbox',
                'Ocp-Apim-Subscription-Key': subscriptionKey,
            },
        }
    );

    console.log('\n📋 ========== FULL STATUS RESPONSE ==========');
    console.log(JSON.stringify(statusRes.data, null, 2));
    console.log('=============================================');

    console.log('\n🎯 STATUS:', statusRes.data.status);
    if (statusRes.data.reason) {
        console.log('REASON:', JSON.stringify(statusRes.data.reason));
    }
    if (statusRes.data.financialTransactionId) {
        console.log('Transaction ID:', statusRes.data.financialTransactionId);
    }
}

testMoMo().catch(err => {
    console.error('\nERROR:');
    if (err.response) {
        console.error('  Status:', err.response.status);
        console.error('  Data:', JSON.stringify(err.response.data, null, 2));
    } else {
        console.error('  Message:', err.message);
    }
});