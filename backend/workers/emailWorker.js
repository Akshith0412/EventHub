const { Worker } = require("bullmq");
const { connection } = require("../config/redis");
const mailService = require("../services/mailService");

const emailWorker = new Worker(
  "email",
  async (job) => {
    const { name, data } = job;
    console.log(`Processing email job: ${name} (ID: ${job.id})`);

    switch (name) {
      case "otp-email":
        await mailService.sendOTPMail(data.email, data.otp);
        break;
      case "welcome-email":
        await mailService.sendWelcomeMail(data.user);
        break;
      case "registration-email":
        await mailService.sendRegistrationMail(data.user, data.event, data.registrationId);
        break;
      case "cancellation-email":
        await mailService.sendCancellationMail(data.user, data.event);
        break;
      case "event-update-email":
        await mailService.sendEventUpdateMail(data.user, data.event);
        break;
      case "event-cancelled-email":
        await mailService.sendEventCancelledMail(data.user, data.event);
        break;
      default:
        console.warn(`Unknown job type: ${name}`);
        throw new Error(`Unknown job type: ${name}`);
    }
  },
  {
    connection,
  }
);

emailWorker.on("completed", (job) => {
  console.log(`Email job ${job.id} (${job.name}) completed successfully.`);
});

emailWorker.on("failed", (job, err) => {
  console.error(`Email job ${job.id ? job.id : "unknown"} (${job ? job.name : "unknown"}) failed:`, err.message);
});

module.exports = emailWorker;
