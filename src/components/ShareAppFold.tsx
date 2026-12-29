/**
 * @fileoverview The app's own QR code, folded away at the bottom of a page
 * (Ed 2026-12-29: easy for everyone to reach, without taking up the page).
 * Open it to show "Website: Rack'em Leagues" and the share link.
 */
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ShareAppCard } from './ShareAppCard';

/** "Share the app", closed until tapped. */
export function ShareAppFold() {
  return (
    <Accordion type="single" collapsible>
      <AccordionItem value="share-app">
        <AccordionTrigger className="text-sm">Share the app</AccordionTrigger>
        <AccordionContent>
          <ShareAppCard title="Share the app"
            description="Scan the QR code or share the link so your friends can join Rack'em Leagues." />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
