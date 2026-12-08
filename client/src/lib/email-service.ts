import { apiRequest } from "./queryClient";

export interface EmailData {
  to: string;
  subject: string;
  html: string;
  patientInfo?: any;
  prescription?: any;
}

export const emailService = {
  async sendPrescriptionToStore(prescription: any, patientInfo: any) {
    try {
      const emailData: EmailData = {
        to: getStoreEmail(prescription.specificStore),
        subject: `NovaLabs DX - New Prescription ${prescription.referenceNumber}`,
        html: generatePrescriptionEmail(prescription, patientInfo),
        patientInfo,
        prescription,
      };

      const response = await apiRequest("POST", "/api/send-email", emailData);
      return response.json();
    } catch (error) {
      console.error("Failed to send prescription email:", error);
      throw error;
    }
  },

  async sendPatientNotification(prescription: any, patientInfo: any) {
    try {
      const emailData: EmailData = {
        to: patientInfo.email,
        subject: `NovaLabs DX - Prescription Ready for Collection`,
        html: generatePatientNotificationEmail(prescription, patientInfo),
        patientInfo,
        prescription,
      };

      const response = await apiRequest("POST", "/api/send-email", emailData);
      return response.json();
    } catch (error) {
      console.error("Failed to send patient notification:", error);
      throw error;
    }
  }
};

function getStoreEmail(storeName: string): string {
  const storeEmails: { [key: string]: string } = {
    'Dischem - Sandton City': 'pharmacy.sandton@dischem.co.za',
    'Dischem - Eastgate Shopping Centre': 'pharmacy.eastgate@dischem.co.za',
    'Clicks - Rosebank Mall': 'rosebank@clicks.co.za',
    'Clicks - Southgate Mall': 'southgate@clicks.co.za',
    'Pick n Pay - Hyde Park Corner': 'pharmacy.hydepark@pnp.co.za',
    'Pick n Pay - Melrose Arch': 'pharmacy.melrose@pnp.co.za',
    'The Local Choice Pharmacy - Fourways': 'fourways@localpharma.co.za',
    'AlphaPharm - Sandton': 'sandton@alphapharm.co.za',
  };
  
  return storeEmails[storeName] || 'pharmacy@example.com';
}

function generatePrescriptionEmail(prescription: any, patientInfo: any): string {
  return `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #2563EB, #1e40af); color: white; padding: 20px; border-radius: 8px 8px 0 0;">
            <h1 style="margin: 0; font-size: 24px;">NovaLabs DX</h1>
            <p style="margin: 5px 0 0 0; opacity: 0.9;">New Prescription Alert</p>
          </div>
          
          <div style="background: #f8f9fa; padding: 20px; border: 1px solid #e9ecef;">
            <h2 style="color: #2563EB; margin-top: 0;">Prescription Details</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Reference Number:</td>
                <td style="padding: 8px 0;">${prescription.referenceNumber}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Patient Name:</td>
                <td style="padding: 8px 0;">${patientInfo.firstName} ${patientInfo.lastName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">ID Number:</td>
                <td style="padding: 8px 0;">${patientInfo.idNumber}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Contact:</td>
                <td style="padding: 8px 0;">${patientInfo.mobile}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; font-weight: bold;">Email:</td>
                <td style="padding: 8px 0;">${patientInfo.email}</td>
              </tr>
            </table>
          </div>
          
          <div style="background: white; padding: 20px; border: 1px solid #e9ecef; border-top: none;">
            <h3 style="color: #2563EB;">Prescribed Medications</h3>
            ${prescription.medications?.map((med: any) => `
              <div style="background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 6px; border-left: 4px solid #2563EB;">
                <h4 style="margin: 0 0 8px 0; color: #dc2626;">${med.pathogen}</h4>
                <p style="margin: 0 0 5px 0; font-weight: bold;">${med.medication}</p>
                <p style="margin: 0; font-style: italic; color: #6b7280;">${med.instructions}</p>
              </div>
            `).join('')}
          </div>
          
          <div style="background: #fef3c7; padding: 15px; border: 1px solid #f59e0b; border-radius: 6px; margin-top: 20px;">
            <p style="margin: 0; color: #92400e;">
              <strong>Important:</strong> Please prepare this prescription for patient collection. 
              Patient will present with valid ID and reference number.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 20px; padding: 20px; background: #f8f9fa; border-radius: 6px;">
            <p style="margin: 0; color: #6b7280; font-size: 14px;">
              This prescription was generated by NovaLabs DX STI Testing System<br>
              For support, contact: support@novalabs.co.za
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}

function generatePatientNotificationEmail(prescription: any, patientInfo: any): string {
  return `
    <html>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #2563EB, #1e40af); color: white; padding: 20px; border-radius: 8px 8px 0 0;">
            <h1 style="margin: 0; font-size: 24px;">NovaLabs DX</h1>
            <p style="margin: 5px 0 0 0; opacity: 0.9;">Your Health, Your Control - Anytime, Anywhere.</p>
          </div>
          
          <div style="background: white; padding: 20px; border: 1px solid #e9ecef;">
            <h2 style="color: #2563EB; margin-top: 0;">Prescription Ready for Collection</h2>
            <p>Dear ${patientInfo.firstName},</p>
            <p>Your prescription is ready for collection at the selected pharmacy/store.</p>
            
            <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #2563EB;">Collection Details</h3>
              <p><strong>Reference Number:</strong> ${prescription.referenceNumber}</p>
              <p><strong>Store:</strong> ${prescription.specificStore}</p>
              <p><strong>What to bring:</strong> Valid ID and this reference number</p>
            </div>
            
            <div style="background: #fef3c7; padding: 15px; border: 1px solid #f59e0b; border-radius: 6px;">
              <h4 style="margin-top: 0; color: #92400e;">Important Reminders</h4>
              <ul style="margin: 0; color: #92400e;">
                <li>Complete the full course of medication as prescribed</li>
                <li>Follow-up testing recommended in 2-3 weeks</li>
                <li>Partner notification and testing advised</li>
                <li>Contact healthcare provider if symptoms persist</li>
              </ul>
            </div>
          </div>
          
          <div style="text-align: center; margin-top: 20px; padding: 20px; background: #f8f9fa; border-radius: 6px;">
            <p style="margin: 0; color: #6b7280; font-size: 14px;">
              Questions? Contact us at support@novalabs.co.za<br>
              Your health information is protected and confidential.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}
