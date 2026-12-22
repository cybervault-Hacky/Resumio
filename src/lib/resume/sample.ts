import type { ResumeDocument } from "./schema";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** A made-up person, used only to show the templates on the public pages. */
export const SAMPLE_RESUME: ResumeDocument = {
  title: "Example resume",
  templateId: "professional-ats",
  density: "standard",
  sections: [
    {
      id: id(1),
      type: "personal",
      title: "Personal Information",
      isVisible: true,
      content: {
        fullName: "Meera Kulkarni",
        headline: "Senior Data Analyst",
        email: "meera.kulkarni@example.com",
        phone: "+91 98765 43210",
        location: "Pune, India",
        website: "",
        linkedin: "linkedin.com/in/example",
        github: "github.com/example",
      },
    },
    {
      id: id(2),
      type: "summary",
      title: "Professional Summary",
      isVisible: true,
      content: {
        text: "Data analyst with five years of experience in retail and logistics. Builds reporting that operations teams rely on every day, and turns messy sales data into clear decisions about stock, pricing and staffing.",
      },
    },
    {
      id: id(3),
      type: "experience",
      title: "Work Experience",
      isVisible: true,
      content: {
        items: [
          {
            id: id(31),
            role: "Senior Data Analyst",
            company: "Kaveri Retail",
            location: "Pune",
            startDate: "Apr 2024",
            endDate: "",
            isCurrent: true,
            description: [
              "Rebuilt the weekly sales report in Power BI, cutting preparation time from 9 hours to 40 minutes.",
              "Found a pricing error across 212 products and worked with the category team to recover ₹18 lakh in margin.",
              "Forecast demand for 64 stores in Python, reducing out-of-stock days by 23% over two quarters.",
              "Train and review the work of two junior analysts.",
            ].join("\n"),
          },
          {
            id: id(32),
            role: "Data Analyst",
            company: "Northline Logistics",
            location: "Mumbai",
            startDate: "Jul 2021",
            endDate: "Mar 2024",
            isCurrent: false,
            description: [
              "Automated daily delivery tracking for 11 regional hubs with SQL and Airflow.",
              "Identified three routes with repeated delays. Revised schedules raised on-time delivery from 86% to 94%.",
              "Presented monthly performance reviews to the operations director.",
            ].join("\n"),
          },
        ],
      },
    },
    {
      id: id(4),
      type: "projects",
      title: "Projects",
      isVisible: true,
      content: {
        items: [
          {
            id: id(41),
            name: "Mandi Price Tracker",
            technologies: "Python, PostgreSQL, Metabase",
            link: "github.com/example/mandi-prices",
            startDate: "2023",
            endDate: "",
            description:
              "Collects daily wholesale prices for 14 crops and publishes a free dashboard with around 300 weekly visitors.",
          },
        ],
      },
    },
    {
      id: id(5),
      type: "education",
      title: "Education",
      isVisible: true,
      content: {
        items: [
          {
            id: id(51),
            degree: "B.Sc. Statistics",
            institution: "Sahyadri College of Science",
            location: "Pune",
            startDate: "2018",
            endDate: "2021",
            score: "CGPA 8.7/10",
            description: "",
          },
        ],
      },
    },
    {
      id: id(6),
      type: "skills",
      title: "Skills",
      isVisible: true,
      content: {
        items: [
          { id: id(61), name: "Analysis", skills: "SQL, Python (pandas, scikit-learn), Excel, A/B testing" },
          { id: id(62), name: "Reporting", skills: "Power BI, Metabase, Looker Studio" },
          { id: id(63), name: "Data tools", skills: "Airflow, dbt, BigQuery, Git" },
        ],
      },
    },
    {
      id: id(7),
      type: "certifications",
      title: "Certifications",
      isVisible: true,
      content: {
        items: [
          {
            id: id(71),
            name: "Power BI Data Analyst Associate",
            issuer: "Microsoft",
            date: "2024",
            link: "",
          },
        ],
      },
    },
    {
      id: id(8),
      type: "languages",
      title: "Languages",
      isVisible: true,
      content: {
        items: [
          { id: id(81), name: "Marathi", level: "Native" },
          { id: id(82), name: "Hindi", level: "Fluent" },
          { id: id(83), name: "English", level: "Fluent" },
        ],
      },
    },
  ],
};
