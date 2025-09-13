# Overview

This is a React-based inventory shortage management system called "مخزن المسك" (Al-Misk Store). The application helps manage suppliers, track product shortages, and create orders for replenishment. It features a bilingual interface with Arabic content and supports WhatsApp integration for supplier communication.

The system is built as a full-stack web application with a modern React frontend using shadcn/ui components and a Node.js/Express backend with PostgreSQL database integration via Drizzle ORM.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript and Vite for development/build tooling
- **UI Library**: shadcn/ui components based on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **Styling**: Tailwind CSS with custom Arabic font (Cairo) and RTL support

## Backend Architecture
- **Runtime**: Node.js with Express.js web framework
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Development**: tsx for TypeScript execution in development
- **Build**: esbuild for production bundling
- **Session Storage**: connect-pg-simple for PostgreSQL-backed sessions

## Database Schema
The application uses four main entities:
- **Suppliers**: Store supplier information including name, WhatsApp number, address, and notes
- **Shortages**: Track product shortages linked to suppliers with quantity and notes
- **Orders**: Manage purchase orders with status tracking (pending, sent, delivered, cancelled)
- **Order Items**: Individual line items linking orders to specific shortages

All tables use UUID primary keys and include timestamp tracking for creation dates.

## Data Storage Strategy
The application implements a dual storage approach:
- **Production**: PostgreSQL database via Neon serverless with Drizzle ORM
- **Development/Fallback**: In-memory storage using Map-based data structures

The storage layer is abstracted through an IStorage interface, allowing seamless switching between implementations.

## UI/UX Design Patterns
- **Component Architecture**: Modular section-based components (ShortagesSection, SuppliersSection, OrdersSection)
- **Navigation**: Tab-based navigation with consistent header layout
- **Arabic Support**: Full RTL layout support with Arabic fonts and localized text
- **Responsive Design**: Mobile-first approach with responsive breakpoints
- **Form Handling**: Consistent form validation and error handling across all sections

# External Dependencies

## Database
- **Neon Database**: Serverless PostgreSQL provider for production database hosting
- **Drizzle Kit**: Database migration and schema management tool

## UI Components
- **Radix UI**: Comprehensive set of accessible component primitives
- **Lucide React**: Icon library for consistent iconography
- **Tailwind CSS**: Utility-first CSS framework for styling

## Development Tools
- **Vite**: Fast development server and build tool with React plugin
- **TypeScript**: Type safety across the entire application
- **PostCSS**: CSS processing with Tailwind CSS and Autoprefixer

## Communication Integration
- **WhatsApp API**: Planned integration for sending order details to suppliers via WhatsApp Business API

## Font Services
- **Google Fonts**: Cairo font family for Arabic text rendering
- **Font Loading**: Optimized font loading with preconnect hints for performance