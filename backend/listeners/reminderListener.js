const appointmentEvents = require('../events/appointmentEvents');

/**
 * Registers the asynchronous SMS reminder listener for appointment-booked events.
 */
function registerReminderListener() {
  appointmentEvents.on('appointment-booked', async (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload;
      console.log(
        `[REMINDER] start ${new Date().toISOString()} - Sending SMS for ${appointmentNo} (${doctorName}, ${date}, ${timeSlot})`
      );

      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log(
        `[REMINDER] done ${new Date().toISOString()} - SMS sent for ${appointmentNo}`
      );
    } catch (err) {
      console.error(`[REMINDER] error ${new Date().toISOString()}:`, err.message);
    }
  });
}

registerReminderListener();

module.exports = registerReminderListener;
