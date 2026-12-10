/** Default values for the admin panel (saved data lives in Lovable Cloud). */

export type ContactInfo = {
  doctor: string;
  title: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  hours: string;
  facebook: string;
};

export const DEFAULT_CONTACT: ContactInfo = {
  doctor: "Dietician Sanzida Sharmeen",
  title: "Senior Clinical Dietician & Nutritionist",
  phone: "+880 1766-662606",
  whatsapp: "",
  email: "sanzida.sharmeen@hotmail.com",
  address: "RMC Hospital, House #19, Road #5, Sector #7, Uttara Model Town, Dhaka 1230",
  hours: "Saturday–Thursday, 10 AM–12 PM & 4 PM–7 PM",
  facebook: "https://www.facebook.com/DieticianSanzida",
};

export const CHAMBERS = ["RMC Hospital, Uttara", "Labaid Diagnostic, Uttara", "Online"];
