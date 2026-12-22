import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Flaps } from '@/components/portfolio/ProjectBoard';
import { SEOHead } from '@/components/seo/SEOHead';

const ROWS = ['Gate 404', 'Cancelled'];

/** 404 page: a departures board announcing that this page isn't going anywhere */
const NotFound = () => (
  <>
    <SEOHead
      title="Page Not Found"
      description="The page you're looking for doesn't exist. Return to the homepage to continue browsing."
    />
    <section className="container-custom flex min-h-[calc(100svh-4rem)] flex-col justify-center py-20">
      <div className="mb-10 flex origin-left flex-col gap-3 md:mb-14 md:scale-[1.7] md:pb-6">
        {ROWS.map((row, i) => (
          <Flaps key={row} text={row} play={1} delay={500 + i * 500} active={i === 1} />
        ))}
      </div>
      <h1 className="text-balance text-[clamp(2.25rem,5.6vw,4.75rem)] leading-none">This page never took off</h1>
      <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">
        The address is wrong or the page has moved. The home page is still running on time.
      </p>
      <Button asChild size="lg" className="mt-8 h-12 w-fit rounded-full px-6 text-base font-semibold">
        <Link to="/">
          <ArrowLeft className="size-4" />
          Back to home
        </Link>
      </Button>
    </section>
  </>
);

export default NotFound;
