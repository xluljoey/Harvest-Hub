const axios = require("axios");
const { v4: uuidv4 } = require("uuid");
require("dotenv").config();

async function setupDisbursement() {
  const disbursementSubscriptionKey =
    process.env.MOMO_DISBURSEMENT_SUBSCRIPTION_KEY;

  if (!disbursementSubscriptionKey) {
    console.error("MOMO_DISBURSEMENT_SUBSCRIPTION_KEY not found in .env");
    console.log("\n📝 Steps to get Disbursement subscription key:");
    console.log("1. Go to https://momodeveloper.mtn.com/");
    console.log('2. Click "Products" → "Disbursements"');
    console.log('3. Click "Subscribe" if not already subscribed');
    console.log(
      '4. Copy the "Primary key" from your Disbursements subscription',
    );
    console.log("5. Add it to .env as MOMO_DISBURSEMENT_SUBSCRIPTION_KEY");
    return;
  }

  const baseUrl = "https://sandbox.momodeveloper.mtn.com";
  const newUserId = uuidv4();

  console.log(
    "📋 Disbursement Subscription Key:",
    disbursementSubscriptionKey.substring(0, 8) + "...",
  );
  console.log("👤 New Disbursement User ID:", newUserId);

  console.log("\n1️⃣ Creating Disbursement API user...");
  try {
    await axios.post(
      `${baseUrl}/v1_0/apiuser`,
      {
        providerCallbackHost: "https://webhook.site",
      },
      {
        headers: {
          "X-Reference-Id": newUserId,
          "Ocp-Apim-Subscription-Key": disbursementSubscriptionKey,
          "Content-Type": "application/json",
        },
      },
    );
    console.log("✅ Disbursement API user created");
  } catch (err) {
    console.error(
      "Failed to create user:",
      err.response?.status,
      err.response?.data,
    );
    return;
  }

  console.log("\n2️⃣ Verifying Disbursement API user...");
  try {
    const verifyRes = await axios.get(`${baseUrl}/v1_0/apiuser/${newUserId}`, {
      headers: {
        "Ocp-Apim-Subscription-Key": disbursementSubscriptionKey,
      },
    });
    console.log("✅ User verified:", JSON.stringify(verifyRes.data, null, 2));
  } catch (err) {
    console.error(
      "Failed to verify user:",
      err.response?.status,
      err.response?.data,
    );
    return;
  }

  console.log("\n3️⃣ Creating Disbursement API key...");
  let newApiKey;
  try {
    const keyRes = await axios.post(
      `${baseUrl}/v1_0/apiuser/${newUserId}/apikey`,
      {},
      {
        headers: {
          "Ocp-Apim-Subscription-Key": disbursementSubscriptionKey,
        },
      },
    );
    newApiKey = keyRes.data.apiKey;
    console.log("✅ Disbursement API key created:", newApiKey);
  } catch (err) {
    console.error(
      "Failed to create API key:",
      err.response?.status,
      err.response?.data,
    );
    return;
  }

  console.log("\n4️⃣ Testing Disbursement credentials...");
  const auth = Buffer.from(`${newUserId}:${newApiKey}`).toString("base64");

  try {
    const tokenRes = await axios.post(
      `${baseUrl}/disbursement/token/`,
      {},
      {
        headers: {
          Authorization: `Basic ${auth}`,
          "Ocp-Apim-Subscription-Key": disbursementSubscriptionKey,
        },
      },
    );
    console.log("✅ Disbursement token obtained successfully");

    console.log("\n5️⃣ Testing disbursement transfer...");
    const referenceId = uuidv4();
    const token = tokenRes.data.access_token;

    await axios.post(
      `${baseUrl}/disbursement/v1_0/transfer`,
      {
        amount: "100",
        currency: "EUR",
        externalId: "disbursement-test-" + Date.now(),
        payee: {
          partyIdType: "MSISDN",
          partyId: "46733123451",
        },
        payerMessage: "Test disbursement",
        payeeNote: "Testing farmer payment",
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Reference-Id": referenceId,
          "X-Target-Environment": "sandbox",
          "Ocp-Apim-Subscription-Key": disbursementSubscriptionKey,
          "Content-Type": "application/json",
        },
      },
    );
    console.log("✅ Disbursement request accepted");

    console.log("⏳ Waiting 5 seconds...");
    await new Promise((resolve) => setTimeout(resolve, 5000));

    const statusRes = await axios.get(
      `${baseUrl}/disbursement/v1_0/transfer/${referenceId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Target-Environment": "sandbox",
          "Ocp-Apim-Subscription-Key": disbursementSubscriptionKey,
        },
      },
    );

    console.log(
      "\n📋 Disbursement status:",
      JSON.stringify(statusRes.data, null, 2),
    );

    if (statusRes.data.status === "SUCCESSFUL") {
      console.log("\n🎉🎉🎉 SUCCESS! Disbursement works!");
    } else {
      console.log(
        "\n⚠️ Status:",
        statusRes.data.status,
        "- Reason:",
        statusRes.data.reason,
      );
    }
  } catch (err) {
    console.error("Test failed:", err.response?.status, err.response?.data);
    return;
  }

  console.log("\n");
  console.log("═══════════════════════════════════════════════════");
  console.log("  🔑 ADD THESE TO YOUR .env FILE:");
  console.log("═══════════════════════════════════════════════════");
  console.log(`MOMO_DISBURSEMENT_USER_ID=${newUserId}`);
  console.log(`MOMO_DISBURSEMENT_API_KEY=${newApiKey}`);
  console.log("═══════════════════════════════════════════════════");
  console.log("\n📝 Your complete .env should have:");
  console.log("# Collection API (for receiving payments)");
  console.log(
    `MOMO_COLLECTION_SUBSCRIPTION_KEY=${process.env.MOMO_SUBSCRIPTION_KEY}`,
  );
  console.log(`MOMO_COLLECTION_USER_ID=${process.env.MOMO_USER_ID}`);
  console.log(`MOMO_COLLECTION_API_KEY=${process.env.MOMO_API_KEY}`);
  console.log("\n# Disbursement API (for paying farmers)");
  console.log(
    `MOMO_DISBURSEMENT_SUBSCRIPTION_KEY=${disbursementSubscriptionKey}`,
  );
  console.log(`MOMO_DISBURSEMENT_USER_ID=${newUserId}`);
  console.log(`MOMO_DISBURSEMENT_API_KEY=${newApiKey}`);
  console.log("\n# Other configs");
  console.log("MOMO_ENVIRONMENT=sandbox");
  console.log("MOMO_CALLBACK_HOST=webhook.site");
  console.log("═══════════════════════════════════════════════════");
}

setupDisbursement().catch((err) => {
  console.error("Setup failed:", err.message);
  if (err.response) {
    console.error("Status:", err.response.status);
    console.error("Data:", JSON.stringify(err.response.data, null, 2));
  }
});
