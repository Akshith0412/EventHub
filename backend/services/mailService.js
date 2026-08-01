const nodemailer=require("nodemailer")


const transport=nodemailer.createTransport({
    service:"gmail",
    auth:{
        user:process.env.EMAIL,
        pass:process.env.PASS,
    }
})

transport.verify(function(err){
    if(err)
        console.log(err);
    else
        console.log("Mail Server Connected");
})

async function sendOTPMail(email,otp)
{
    return transport.sendMail({
        from:process.env.EMAIL,
        to:email,
        subject:"OTP for Account Verification",
         html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
            <h2 style="color: #333; text-align: center;">Email Verification</h2>

            <p>Hello,</p>

            <p>Use the following One-Time Password (OTP) to verify your email address:</p>

            <div style="text-align: center; margin: 30px 0;">
                <span style="display: inline-block; padding: 15px 30px; font-size: 32px; font-weight: bold; letter-spacing: 8px; background-color: #f4f4f4; border-radius: 8px;">
                ${otp}
                </span>
            </div>

            <p>This OTP is valid for <strong>10 minutes</strong>.</p>

            <p>If you did not request this OTP, you can safely ignore this email.</p>

            <hr />

            <p style="font-size: 12px; color: #777;">
                This is an automated email. Please do not reply.
            </p>
            </div>
        `
    })
}

async function sendWelcomeMail(user)
{
    return transport.sendMail({
        from:process.env.EMAIL,
        to:user.email,
        subject: "Welcome to EventHub! 🎉",
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e5e5e5; border-radius: 8px;">
            
            <h1 style="color: #2c3e50; text-align: center;">
                Welcome to EventHub! 🎉
            </h1>

            <p>Hi <strong>${user.name}</strong>,</p>

            <p>
                We're excited to have you on board! Your account has been successfully
                created and verified.
            </p>

            <p>
                You can now explore all the features our platform has to offer.
            </p>

            <div style="text-align: center; margin: 30px 0;">
                <a href="https://yourapp.com"
                style="background-color: #007bff; color: #ffffff; padding: 12px 24px;
                        text-decoration: none; border-radius: 5px; font-weight: bold;">
                Get Started
                </a>
            </div>

            <p>
                If you have any questions or need assistance, feel free to reach out to
                our support team. We're always happy to help!
            </p>

            <p>
                Thanks for joining us,<br>
                <strong>The EventHub Team</strong>
            </p>

            <hr style="margin-top: 30px;" />

            <p style="font-size: 12px; color: #777; text-align: center;">
                This is an automated email. Please do not reply.
            </p>

            </div>
        `
    })
}

async function sendRegistrationMail(user, event, registrationId) {
    return transport.sendMail({
        from: process.env.EMAIL,
        to: user.email,
        subject: `Registration Confirmed for ${event.eventName}`,
        text: `
            Hello ${user.name},

            Your registration for "${event.eventName}" has been confirmed.

            Registration Details:
            - Registration ID: ${registrationId || 'N/A'}
            - Event: ${event.eventName}
            - Date: ${event.Date}
            - Venue: ${event.venue}

            We look forward to seeing you!

            Regards,
            Event Team
                    `,
                    html: `
                        <h2>Registration Confirmed 🎉</h2>
                        <p>Hello <strong>${user.name}</strong>,</p>

                        <p>Your registration for <strong>${event.eventName}</strong> has been confirmed.</p>

                        <h3>Registration Details</h3>
                        <ul>
                            <li><strong>Registration ID:</strong> ${registrationId || 'N/A'}</li>
                            <li><strong>Event:</strong> ${event.eventName}</li>
                            <li><strong>Date:</strong> ${event.Date}</li>
                            <li><strong>Venue:</strong> ${event.venue}</li>
                        </ul>

                        <p>We look forward to seeing you!</p>

                        <p>Regards,<br>Event Team</p>
            `
    });
}


async function sendCancellationMail(user, event) {
    return transport.sendMail({
        from: process.env.EMAIL,
        to: user.email,
        subject: `Registration Cancelled for ${event.eventName}`,
        text: `
            Hello ${user.name},

            Your registration for "${event.eventName}" has been cancelled successfully.

            Event Details:
            - Event: ${event.eventName}
            - Date: ${event.Date}
            - Venue: ${event.venue}

            If this cancellation was not requested by you, please contact the Event Team.

            Regards,
            Event Team
                    `,
                    html: `
                        <h2>Registration Cancelled</h2>

                        <p>Hello <strong>${user.name}</strong>,</p>

                        <p>Your registration for <strong>${event.eventName}</strong> has been <strong>cancelled</strong>.</p>

                        <h3>Event Details</h3>
                        <ul>
                            <li><strong>Event:</strong> ${event.eventName}</li>
                            <li><strong>Date:</strong> ${event.Date}</li>
                            <li><strong>Venue:</strong> ${event.venue}</li>
                        </ul>

                        <p>If this cancellation was not requested by you, please contact the Event Team.</p>

                        <p>Regards,<br>Event Team</p>
        `
    });
}

async function sendEventUpdateMail(user, event) {
    return transport.sendMail({
        from: process.env.EMAIL,
        to: user.email,
        subject: `Important Update: ${event.eventName} 📢`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e5e5e5; border-radius: 8px;">
            <h2 style="color: #d35400; text-align: center;">Event Update Alert 📢</h2>
            <p>Hi <strong>${user.name}</strong>,</p>
            <p>Please note that the event <strong>"${event.eventName}"</strong> you are registered for has been updated by the organizer.</p>
            <h3>Updated Event Details</h3>
            <ul>
                <li><strong>Event:</strong> ${event.eventName}</li>
                <li><strong>New Date/Time:</strong> ${event.Date}</li>
                <li><strong>Venue:</strong> ${event.venue}</li>
                <li><strong>Description:</strong> ${event.Description}</li>
            </ul>
            <p>If you have any questions or can no longer attend, you can manage your registration in the app.</p>
            <p>Regards,<br><strong>The EventHub Team</strong></p>
            </div>
        `
    });
}

async function sendEventCancelledMail(user, event) {
    return transport.sendMail({
        from: process.env.EMAIL,
        to: user.email,
        subject: `Event Cancelled: ${event.eventName} ⚠️`,
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e5e5e5; border-radius: 8px;">
            <h2 style="color: #c0392b; text-align: center;">Event Cancelled ⚠️</h2>
            <p>Hi <strong>${user.name}</strong>,</p>
            <p>We regret to inform you that the event <strong>"${event.eventName}"</strong> you registered for has been cancelled by the creator.</p>
            <p>If you purchased tickets, a full refund has been initiated and will be credited to your account shortly.</p>
            <p>We apologize for any inconvenience caused.</p>
            <p>Regards,<br><strong>The EventHub Team</strong></p>
            </div>
        `
    });
}

module.exports = {
    sendOTPMail,
    sendWelcomeMail,
    sendRegistrationMail,
    sendCancellationMail,
    sendEventUpdateMail,
    sendEventCancelledMail,
}