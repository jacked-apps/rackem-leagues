/**
 * @fileoverview Public Home Page
 *
 * Landing page for Rack'em Leagues. Shows public content that anyone can browse,
 * whether logged in or not. This is a discovery page for the app.
 *
 * Live today: "Run Your Own League" (the public Become a League Operator page),
 * Official Rules, Learn (the glossary) and About Us. Visitors get Sign in +
 * Create account buttons up top; a signed-in member gets a
 * "Go to My Teams" button;
 * My Teams sends a member with no team here for more options.
 *
 * Coming soon (placeholder cards): Find a League — the league finder
 * (docs/list/2026-11-13-league-finder.md) — and Find a Tournament
 * (docs/list/2026-11-16-scheduled-tournaments-finder.md).
 */
import { Link } from 'react-router-dom';
import { useUser } from '../context/useUser';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/PageHeader';
import {
  MapPin, Trophy, BookOpen, Briefcase, GraduationCap, Info, Users, ArrowRight, LogIn, UserPlus,
} from 'lucide-react';
import { ShareAppCard } from '@/components/ShareAppCard';
import { toast } from 'sonner';
import { isProduction } from '@/config/environment';

/**
 * Feature card for the public home page
 * Shows a clickable card with icon, title, and description
 * Currently shows "Coming Soon" toast on click
 */
interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

function FeatureCard({ icon, title, description }: FeatureCardProps) {
  const handleClick = () => {
    toast.info('Coming Soon', {
      description: `${title} will be available in a future update.`,
    });
  };

  return (
    <Card
      className="cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
      onClick={handleClick}
    >
      <CardHeader className="flex flex-row items-center gap-4">
        <div className="p-2 bg-primary/10 rounded-lg text-primary">{icon}</div>
        <div>
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </CardHeader>
    </Card>
  );
}

/**
 * A live Home card that opens a page.
 * Same look as FeatureCard, but it navigates instead of saying "Coming Soon".
 */
function LinkCard({ to, icon, title, description }: FeatureCardProps & { to: string }) {
  return (
    <Link to={to}>
      <Card className="cursor-pointer hover:border-primary/50 hover:shadow-md transition-all">
        <CardHeader className="flex flex-row items-center gap-4">
          <div className="p-2 bg-primary/10 rounded-lg text-primary">{icon}</div>
          <div>
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </CardHeader>
      </Card>
    </Link>
  );
}

export const Home: React.FC = () => {
  const { loading: authLoading, isLoggedIn } = useUser();

  // Show loading while checking auth status
  if (authLoading) {
    return (
      <div>
        <PageHeader title="Rack'em Leagues" />
        <div className="max-w-2xl mx-auto p-6">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  // Public home page - available to everyone (logged in or not).
  // The header's built-in identity slot handles auth UI (avatar → /profile
  // when logged in, "Sign in" button when logged out), so this page no
  // longer needs to thread auth buttons through rightContent.
  return (
    <div>
      {/* No back arrow: Home is the top page. About is a card below. */}
      <PageHeader title="Rack'em Leagues" subtitle="Pool league management made simple" />

      <div className="max-w-4xl mx-auto p-6 space-y-8">
        {/* My Teams CTA (it said "My Dashboard", which now just forwards to
            My Teams) — only shown when the user is signed in.
            Previously the only route to /dashboard from the home page
            was via the hamburger menu, which is too hidden for what
            is effectively the primary landing destination for every
            logged-in user. Full-width primary button sits above the
            public Explore cards so it's the first thing logged-in
            users see; signed-out users see the Explore cards alone
            (which makes sense for the public-discovery framing of
            the home page). */}
        {isLoggedIn && (
          <Link to="/my-teams" className="block">
            <Button
              size="lg"
              loadingText="none"
              className="w-full h-14 text-base font-semibold flex items-center justify-center gap-3"
            >
              <Users className="h-5 w-5" />
              Go to My Teams
              <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        )}

        {/* Visitors: the front door. Sign in / create an account right here,
            instead of only a small icon in the header (Ed, 2026-11-16). The
            cards below let them look around first. */}
        {!isLoggedIn && (
          <div className="grid grid-cols-2 gap-3">
            <Link to="/login" className="block">
              <Button size="lg" loadingText="none" className="w-full h-14 text-base font-semibold">
                <LogIn className="h-5 w-5" />
                Sign in
              </Button>
            </Link>
            <Link to="/register" className="block">
              <Button
                size="lg"
                variant="outline"
                loadingText="none"
                className="w-full h-14 text-base font-semibold"
              >
                <UserPlus className="h-5 w-5" />
                Create account
              </Button>
            </Link>
          </div>
        )}

        {/* Feature cards */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-center text-muted-foreground">
            Explore
          </h2>

          {/* Ordered by what a newcomer most likely wants: find a league to play
              in or a tournament to enter, then start a league (Ed, 2026-11-16). Find a
              League and Find a Tournament are still placeholders, so their text
              says Coming Soon up front. Standings and Live
              Scoreboards were dropped: a signed-out visitor has no league for
              us to show, and members reach both from the menu (Ed, 2026-11-16). */}
          <div className="grid grid-cols-1 gap-4">
            {/* Player Pool search: GATED until Ed checks staging
                (docs/list/2026-12-01-gated-player-pool.md). Production keeps
                the Coming Soon card. */}
            {isProduction ? (
              <FeatureCard
                icon={<MapPin className="h-6 w-6" />}
                title="Find a League"
                description="Coming soon: search for leagues near you to join."
              />
            ) : (
              <LinkCard
                to="/find"
                icon={<MapPin className="h-6 w-6" />}
                title="Find a League"
                description="Search by organization, operator, venue, city or zip, and join its Player Pool."
              />
            )}

            <FeatureCard
              icon={<Trophy className="h-6 w-6" />}
              title="Find a Tournament"
              description="Coming soon: find tournaments near you and sign up early."
            />

            <LinkCard
              to="/become-league-operator"
              icon={<Briefcase className="h-6 w-6" />}
              title="Run Your Own League"
              description="See what it takes to become a league operator, and what it costs."
            />

            <LinkCard
              to="/rules"
              icon={<BookOpen className="h-6 w-6" />}
              title="Official Rules"
              description="Browse the BCA / CSI rulebook. Search any rule to settle a dispute."
            />

            <LinkCard
              to="/learn"
              icon={<GraduationCap className="h-6 w-6" />}
              title="Learn"
              description="How Rack'em Leagues works: handicaps, formats, scoring and the words we use."
            />

            <LinkCard
              to="/about"
              icon={<Info className="h-6 w-6" />}
              title="About Us"
              description="Who we are and why we built Rack'em Leagues."
            />

          </div>
        </div>

        {/* Share the app */}
        <ShareAppCard
          description="Scan the QR code or share the link so your teammates can join Rack'em Leagues."
        />

        {/* Brief description */}
        <div className="text-center text-muted-foreground space-y-2 pt-4 border-t">
          <p>
            Rack'em Leagues helps pool league operators manage their leagues,
            track scores, and keep players connected.
          </p>
          <p className="text-sm">
            Players can view schedules, score matches, and keep up with their stats and standings all in one place.
          </p>
        </div>
      </div>
    </div>
  );
};
