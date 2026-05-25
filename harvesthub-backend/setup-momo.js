
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

async function setupMoMo() {
    const subscriptionKey = process.env.MOMO_SUBSCRIPTION_KEY;
    const baseUrl = 'https://sandbox.momodeveloper.mtn.com';
    
    const newUserId = uuidv4();
    
    console.log('📋 Subscription Key:', subscriptionKey.substring(0, 8) + '...');
    console.log('👤 New User ID:', newUserId);
    
    console.log('\n1️⃣ Creating API user...');
    try {
        await axios.post(
            `${baseUrl}/v1_0/apiuser`,
            {
                providerCallbackHost: 'https://webhook.site'
            },
            {
                headers: {
                    'X-Reference-Id': newUserId,
                    'Ocp-Apim-Subscription-Key': subscriptionKey,
                    'Content-Type': 'application/json',
                },
            }
        );
        console.log('API user created');
    } catch (err) {
        console.error('Failed to create user:', err.response?.status, err.response?.data);
        return;
    }

    console.log('\n2️⃣ Verifying API user...');
    try {
        const verifyRes = await axios.get(
            `${baseUrl}/v1_0/apiuser/${newUserId}`,
            {
                headers: {
                    'Ocp-Apim-Subscription-Key': subscriptionKey,
                },
            }
        );
        console.log('User verified:', JSON.stringify(verifyRes.data, null, 2));
    } catch (err) {
        console.error('Failed to verify user:', err.response?.status, err.response?.data);
        return;
    }

    console.log('\n3️⃣ Creating API key...');
    let newApiKey;
    try {
        const keyRes = await axios.post(
            `${baseUrl}/v1_0/apiuser/${newUserId}/apikey`,
            {},
            {
                headers: {
                    'Ocp-Apim-Subscription-Key': subscriptionKey,
                },
            }
        );
        newApiKey = keyRes.data.apiKey;
        console.log('API key created:', newApiKey);
    } catch (err) {
        console.error('Failed to create API key:', err.response?.status, err.response?.data);
        return;
    }

    console.log('\n4️⃣ Testing new credentials...');
    const auth = Buffer.from(`${newUserId}:${newApiKey}`).toString('base64');
    
    try {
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
        console.log('Token obtained successfully');

        console.log('\n5️⃣ Testing payment...');
        const referenceId = uuidv4();
        const token = tokenRes.data.access_token;

        await axios.post(
            `${baseUrl}/collection/v1_0/requesttopay`,
            {
                amount: '5.00',
                currency: 'EUR',
                externalId: 'setup-test-' + Date.now(),
                payer: {
                    partyIdType: 'MSISDN',
                    partyId: '46733123450',
                },
                payerMessage: 'Setup test',
                payeeNote: 'Test',
            },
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
        console.log('Payment request accepted');

        console.log('⏳ Waiting 5 seconds...');
        await new Promise(resolve => setTimeout(resolve, 5000));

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

        console.log('\n📋 Payment status:', JSON.stringify(statusRes.data, null, 2));

        if (statusRes.data.status === 'SUCCESSFUL') {
            console.log('\n🎉🎉🎉 SUCCESS! Payment works!');
        } else {
            console.log('\n⚠️ Status:', statusRes.data.status, '- Reason:', statusRes.data.reason);
        }

    } catch (err) {
        console.error('Test failed:', err.response?.status, err.response?.data);
        return;
    }

    console.log('\n');
    console.log('═══════════════════════════════════════════');
    console.log('  🔑 UPDATE YOUR .env FILE WITH THESE:');
    console.log('═══════════════════════════════════════════');
    console.log(`MOMO_USER_ID=${newUserId}`);
    console.log(`MOMO_API_KEY=${newApiKey}`);
    console.log('═══════════════════════════════════════════');
}

setupMoMo().catch(err => {
    console.error('Setup failed:', err.message);
    if (err.response) {
        console.error('Status:', err.response.status);
        console.error('Data:', JSON.stringify(err.response.data, null, 2));
    }
});