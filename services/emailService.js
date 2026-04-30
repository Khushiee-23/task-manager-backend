let nodemailer;
try {
    nodemailer = require('nodemailer');
} catch (error) {
    console.error('❌ Nodemailer not installed:', error.message);
}

class EmailService {
    constructor() {
        this.enabled = false;

        if (!nodemailer) {
            // console.log('📧 Email service disabled (nodemailer not found)');
            return;
        }

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
            // console.log('📧 Email service disabled (credentials missing)');
            return;
        }

        try {
            this.transporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: process.env.EMAIL_USER,
                    pass: process.env.EMAIL_PASSWORD,
                },
            });

            this.enabled = true;
            // console.log('✅ Email service initialized for:', process.env.EMAIL_USER);
        } catch (error) {
            console.error('❌ Email transporter error:', error.message);
            this.enabled = false;
        }
    }

    async sendTaskCreatedEmail(user, task) {
            if (!this.enabled) {
                console.log('⚠️ Email disabled - skipping task created notification');
                return false;
            }

            const mailOptions = {
                    from: process.env.EMAIL_USER,
                    to: user.email,
                    subject: 'New Task Created - Task Manager',
                    html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Task Created Successfully!</h2>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">${task.title}</h3>
            <p>${task.description || 'No description'}</p>
            <p><strong>Priority:</strong> ${task.priority.toUpperCase()}</p>
            <p><strong>Status:</strong> ${task.status.replace('-', ' ').toUpperCase()}</p>
            ${task.dueDate ? `<p><strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleDateString()}</p>` : ''}
          </div>
          <p>View your tasks at <a href="${process.env.FRONTEND_URL || 'https://task-manager-frontend1-jw39.onrender.com'}">Task Manager</a></p>
        </div>
      `,
    };

    try {
      // console.log('📤 Sending email to:', user.email);
      const info = await this.transporter.sendMail(mailOptions);
      // console.log('✅ Task created email sent! Message ID:', info.messageId);
      return true;
    } catch (error) {
      console.error('❌ Error sending email:', error.message);
      return false;
    }
  }

  async sendTaskReminderEmail(user, task) {
    if (!this.enabled) return false;

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: `Reminder: "${task.title}" is due soon`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">Task Reminder</h2>
          <div style="background: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
            <h3 style="margin-top: 0;">${task.title}</h3>
            <p>${task.description || 'No description'}</p>
            <p><strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleDateString()}</p>
            <p><strong>Priority:</strong> ${task.priority.toUpperCase()}</p>
          </div>
          <p>Don't forget to complete this task!</p>
          <p><a href="${process.env.FRONTEND_URL || 'https://task-manager-frontend1-jw39.onrender.com'}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Task</a></p>
        </div>
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
    // console.log('✅ Task reminder email sent to:', user.email);
      return true;
    } catch (error) {
      console.error('❌ Error sending reminder email:', error.message);
      return false;
    }
  }

  async sendDailySummaryEmail(user, tasks) {
    if (!this.enabled) return false;

    const dueTodayTasks = tasks.filter(task => {
      if (!task.dueDate || task.status === 'completed') return false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dueDate = new Date(task.dueDate);
      return dueDate >= today && dueDate < tomorrow;
    });

    const overdueTasks = tasks.filter(task => {
      if (!task.dueDate || task.status === 'completed') return false;
      return new Date(task.dueDate) < new Date();
    });

    const completedToday = tasks.filter(task => {
      if (task.status !== 'completed') return false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const updatedDate = new Date(task.updatedAt);
      return updatedDate >= today;
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: 'Your Daily Task Summary',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Daily Task Summary</h2>
          
          ${completedToday.length > 0 ? `
          <div style="background: #ecfdf5; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <h3 style="color: #059669; margin-top: 0;">✅ Completed Today (${completedToday.length})</h3>
            <ul>
              ${completedToday.map(task => `<li>${task.title}</li>`).join('')}
            </ul>
          </div>
          ` : ''}
          
          ${dueTodayTasks.length > 0 ? `
          <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <h3 style="color: #d97706; margin-top: 0;">📅 Due Today (${dueTodayTasks.length})</h3>
            <ul>
              ${dueTodayTasks.map(task => `<li>${task.title}</li>`).join('')}
            </ul>
          </div>
          ` : ''}
          
          ${overdueTasks.length > 0 ? `
          <div style="background: #fef2f2; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <h3 style="color: #dc2626; margin-top: 0;">⚠️ Overdue (${overdueTasks.length})</h3>
            <ul>
              ${overdueTasks.map(task => `<li>${task.title}</li>`).join('')}
            </ul>
          </div>
          ` : ''}
          
          <p>Total Active Tasks: ${tasks.filter(t => t.status !== 'completed').length}</p>
          <p><a href="${process.env.FRONTEND_URL || 'https://task-manager-frontend1-jw39.onrender.com'}" style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">Manage Tasks</a></p>
        </div>
      `,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      // console.log('✅ Daily summary email sent to:', user.email);
      return true;
    } catch (error) {
      console.error('❌ Error sending daily summary:', error.message);
      return false;
    }
  }
}

module.exports = new EmailService();