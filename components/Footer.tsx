import Link from '@/components/LocaleLink';

export default function Footer() {
  return (
    <footer className="relative bg-dark-green-gradient pt-20 pb-10 border-t-4 border-accent overflow-hidden">
      {/* Subtle background pattern overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.04] bg-[url('/pattern.svg')] bg-repeat z-0"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Footer Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-12 mb-16">
          
          {/* Brand Col */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex items-center gap-3 mb-6 group">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white backdrop-blur-sm group-hover:bg-accent group-hover:text-primary-900 transition-colors">
                <i className="fa-solid fa-moon text-sm"></i>
              </div>
              <span className="font-bold text-xl tracking-tight text-white">Prayer<span className="text-accent">Times</span></span>
            </Link>
            <p className="text-primary-200 text-sm leading-relaxed mb-6">
              A comprehensive digital companion for Muslims worldwide. Experience accurate prayer times, read the Quran, and explore essential Islamic resources in a modern, serene interface.
            </p>
          </div>

          {/* Col 1 */}
          <div className="md:col-start-2">
            <h4 className="text-white font-bold tracking-wider uppercase text-xs mb-6 text-accent">Quick Links</h4>
            <ul className="space-y-4 text-sm font-medium">
              <li><Link href="/prayer-times" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Prayer Times Today</Link></li>
              <li><Link href="/prayer-times/monthly" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Monthly Timetable</Link></li>
              <li><Link href="/calendar" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Islamic Calendar</Link></li>
              <li><Link href="/ramadan" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Ramadan</Link></li>
              <li><Link href="/tools/zakat-calculator" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Zakat Calculator</Link></li>
            </ul>
          </div>

          {/* Col 2 */}
          <div>
            <h4 className="text-white font-bold tracking-wider uppercase text-xs mb-6 text-accent">Resources</h4>
            <ul className="space-y-4 text-sm font-medium">
              <li><Link href="/quran" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Al-Quran Online</Link></li>
              <li><Link href="/hadith" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Hadith Collection</Link></li>
              <li><Link href="/duas" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Dua Library</Link></li>
              <li><Link href="/tools/99-names" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">99 Names of Allah</Link></li>
            </ul>
          </div>

          {/* Col 3 */}
          <div>
            <h4 className="text-white font-bold tracking-wider uppercase text-xs mb-6 text-accent">Company</h4>
            <ul className="space-y-4 text-sm font-medium">
              <li><Link href="/about" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">About Us</Link></li>
              <li><Link href="#" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Contact Support</Link></li>
              <li><Link href="#" className="text-primary-100 hover:text-white hover:translate-x-1 inline-block transition-all">Mobile Apps</Link></li>
              <li><Link href="#" className="text-accent font-bold hover:text-white hover:translate-x-1 inline-block transition-all">Donate / Support Us</Link></li>
            </ul>
          </div>

        </div>

        {/* Bottom Copyright & Socials */}
        <div className="border-t border-primary-700/50 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
          
          <p className="text-sm text-primary-300 text-center md:text-left">
            &copy; 2026 PrayerTimes Portal. All rights reserved. 
            <span className="mx-3 opacity-50">|</span> 
            <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link> 
            <span className="mx-3 opacity-50">|</span> 
            <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
          </p>

          <div className="flex space-x-3">
            <Link href="#" className="w-10 h-10 rounded-full bg-primary-800/50 border border-primary-700 flex items-center justify-center text-primary-200 hover:bg-accent hover:text-primary-900 hover:border-accent transition-all duration-300">
              <i className="fa-brands fa-facebook-f text-sm"></i>
            </Link>
            <Link href="#" className="w-10 h-10 rounded-full bg-primary-800/50 border border-primary-700 flex items-center justify-center text-primary-200 hover:bg-accent hover:text-primary-900 hover:border-accent transition-all duration-300">
              <i className="fa-brands fa-twitter text-sm"></i>
            </Link>
            <Link href="#" className="w-10 h-10 rounded-full bg-primary-800/50 border border-primary-700 flex items-center justify-center text-primary-200 hover:bg-accent hover:text-primary-900 hover:border-accent transition-all duration-300">
              <i className="fa-brands fa-instagram text-sm"></i>
            </Link>
            <Link href="#" className="w-10 h-10 rounded-full bg-primary-800/50 border border-primary-700 flex items-center justify-center text-primary-200 hover:bg-accent hover:text-primary-900 hover:border-accent transition-all duration-300">
              <i className="fa-brands fa-youtube text-sm"></i>
            </Link>
          </div>

        </div>
      </div>
    </footer>
  );
}
