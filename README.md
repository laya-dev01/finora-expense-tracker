# Finora — Smart Expense & Budget Management

A calm, responsive personal expense tracker built with **HTML5, CSS3, Vanilla JavaScript (ES6+), Chart.js**, and **Browser `localStorage`**. Developed as a Web Development Internship project to put core frontend fundamentals and Git version control workflows into practice.

---

## Live Demo

- **Live Site:** https://laya-dev01.github.io/finora-expense-tracker/
- **GitHub Repository:** https://github.com/laya-dev01/finora-expense-tracker.git

---

## Dashboard Preview

![Finora Dashboard Preview](assets/preview.PNG)

---

## Key Features

- **Real-Time Financial Snapshot:** Automatically calculates total balance, income, expenses, and net savings rate as transactions are added, edited, or deleted.
- **Date-Wise Transaction Filtering:** Built-in date picker on the Transactions page to inspect entries for a specific day, plus a quick **Clear date** button.
- **Sorting & Search Controls:** Filter by search query, type (`All`, `Income`, `Expense`), and category, and sort entries by:
  - Newest first
  - Oldest first
  - Amount: high to low
  - Amount: low to high
  - Name: A to Z
- **Monthly Budgets:** Set spending limits per category with visual progress bars and an overall monthly budget ring indicator.
- **Interactive Insights:** Doughnut chart for category-wise spending breakdown and a 6-month income vs. expenses cash flow bar chart powered by **Chart.js**.
- **Data Persistence & Backup:** All data is saved locally in the browser using the `localStorage` API, with options to **Export CSV**, **Download JSON Backup**, **Import Backup**, or clear app data.
- **Light & Dark Mode:** Toggle between Midnight Emerald dark mode and light mode, with your preference persisted across reloads.
- **Multi-Currency Support:** Display amounts in **INR (`₹`)**, **USD (`$`)**, **EUR (`€`)**, or **GBP (`£`)**.
- **Fully Responsive Layout:** Adapts cleanly across desktops, laptops, tablets, and mobile devices, with a collapsible sidebar and touch-friendly tables.

---

## Tech Stack

- **HTML5** — Semantic structure, accessible dialogs, and native form validation
- **CSS3** — Custom properties (CSS variables), Flexbox, Grid, responsive media queries, and dark/light theming
- **JavaScript (ES6+)** — Modular DOM manipulation, filtering/sorting logic, and `localStorage` persistence
- **Chart.js** — Interactive spending breakdown and cash flow visualizations
- **Git & GitHub** — Version control, structured commits, and GitHub Pages deployment

---

## Folder Structure

```text
finora-expense-tracker/
├── index.html          # Main application layout and modal dialogs
├── README.md           # Project documentation
├── LICENSE             # MIT License
├── .gitignore          # Ignored system and editor files
├── css/
│   └── styles.css      # Design system, responsive layout, and dark mode
├── js/
│   └── app.js          # Application state, CRUD, charts, filters, and sorting
└── assets/
    ├── favicon.svg     # Browser tab icon
    └── preview.png     # Dashboard screenshot (add your own)
```

---

## Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/finora-expense-tracker.git
   ```
2. **Open the project folder:**
   ```bash
   cd finora-expense-tracker
   ```
3. **Run locally:**
   Open `index.html` directly in your browser—no build step or package installation is required.

> **Note:** An internet connection is needed to load Google Fonts and Chart.js from the CDN.

---

## Deployment (GitHub Pages)

1. Push the project files to a GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose the `main` branch and `/ (root)` folder, then click **Save**.
5. Copy the generated URL and paste it into the **Live Demo** section at the top of this README.

---

## What I Learned

- Structuring vanilla JavaScript cleanly around a centralized state and render cycle.
- Building dynamic DOM updates, filtering, sorting, and form validation without external frameworks.
- Persisting client-side data reliably with `localStorage`, JSON backups, and CSV export.
- Designing responsive layouts using CSS Grid, Flexbox, fluid `clamp()` sizing, and media queries.
- Maintaining a clean development workflow using Git commits and feature branches.

---

## Future Improvements

- Recurring monthly transactions (e.g., rent, subscriptions)
- Custom user-defined categories
- Monthly printable PDF summary report

---

## License

This project is open source and available under the [MIT License](LICENSE).
