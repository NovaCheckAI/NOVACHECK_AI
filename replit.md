# NovaLabs DX - STI Test Kit Application

## Overview

NovaLabs DX is a medical diagnostic application for STI testing using physical kits. It provides a mobile-first progressive web application workflow from patient registration and test result recording to prescription fulfillment at partner stores. The project aims to provide an advanced, accessible, and comprehensive medical diagnostic platform focused on healthcare compliance and user experience, with a vision to enhance public health outcomes by simplifying access to essential medical diagnostics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

The application employs a full-stack monorepo architecture, separating client and server components.

### Core Architectural Decisions:
- **Frontend**: React-based SPA using Vite, with Wouter for client-side routing.
- **Backend**: Express.js REST API developed with TypeScript.
- **Database**: PostgreSQL with Drizzle ORM for type-safe operations.
- **UI/UX**: Tailwind CSS for styling and shadcn/ui for consistent components.
- **State Management**: TanStack Query for server state management.
- **Deployment**: Configured for Replit, serving static frontend assets from Express in production.
- **Internationalization**: Full multi-language support implemented using `react-i18next` for all 11 official South African languages, with browser language detection and dynamic switching.
- **Medical History**: Redesigned medical history collection using yes/no questions with conditional text areas and a trimester dropdown for pregnancy.
- **Test Panel System**: Overhauled to align with a new 2-panel STD test kit structure (Panel 1: 6 pathogens; Panel 2: 4 pathogens), updating database schemas accordingly.
- **Prescription Workflow**: Implemented a doctor review system where test results trigger prescription reviews, replacing direct prescription generation. This includes comprehensive medical history for doctor review and a 30-minute turnaround time.
- **Branding**: Incorporated "Nexus Health Technologies" branding across all main pages with a consistent footer.
- **Admin & Doctor Management**: Includes a master admin emergency access system and a comprehensive doctor management panel in the admin dashboard with password reset and profile display.
- **Data Simulation**: Mock data simulation system with 2000 test results for analytics demonstration, particularly for Preeclampsia Risk Analytics.
- **Treatment Recommendations**: Integrated comprehensive STI information, partner safety guidelines, and evidence-based treatment protocols adhering to South African guidelines, including drug resistance prevention and special dosing protocols.
- **Data Models**: Manages Patients, Test Results (now including specific STD and blood test panels), and Prescriptions.
- **Data Flow**: Patient Registration → Test Selection (photographing test strips) → Result Recording → Result Review → Store Selection → Prescription Generation (via doctor review).

### Technical Implementations:
- **Image Handling**: Custom image upload component with increased payload size limits (10MB) and server-side image storage.
- **Data Storage**: Migrated from in-memory storage to PostgreSQL, with optimized storage for medical history to prevent localStorage quota issues.
- **Authentication**: Master admin credentials hardcoded for emergency access, bypassing database authentication.
- **UI Improvements**: Enhanced visual feedback, updated confirmation pages to reflect the doctor review process, and a comprehensive medical history form.

## External Dependencies

- **Database**: Neon PostgreSQL serverless database.
- **Email Service**: SMTP integration (Nodemailer).
- **UI/UX Libraries**: Radix UI (headless components), Lucide React (icons), TanStack Query (server state), React Hook Form (forms).
- **Development Tools**: Vite, TypeScript, ESBuild.
- **Translation Library**: react-i18next.