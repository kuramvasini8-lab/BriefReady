import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-500">
              Evidence-based project requirement reviews for freelancers, startups,
              and development teams. Powered by Gemini AI and the Assumption Firewall.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm font-medium text-slate-600">
            <Link to="/#about" className="transition hover:text-indigo-600">
              About
            </Link>
            <Link to="/#features" className="transition hover:text-indigo-600">
              Features
            </Link>
            <Link to="/analyze" className="transition hover:text-indigo-600">
              Analyse Project
            </Link>
            <a
              href="mailto:hello@briefready.app"
              className="transition hover:text-indigo-600"
            >
              Contact
            </a>
            <Link to="/#privacy" className="transition hover:text-indigo-600">
              Privacy Policy
            </Link>
          </div>
        </div>

        <div
          id="privacy"
          className="mt-8 flex flex-col justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center"
        >
          <p>© {new Date().getFullYear()} BriefReady. All rights reserved.</p>
          <p>
            Privacy Note: Working analyses are stored locally in your browser; API keys remain securely on the server.
          </p>
        </div>
      </div>
    </footer>
  );
}
