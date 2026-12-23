import { Nav } from "@/components/site/Nav";
import { Hero } from "@/components/site/Hero";
import { Marquee } from "@/components/site/Marquee";
import { About } from "@/components/site/About";
import { Story } from "@/components/site/Story";
import { Bento } from "@/components/site/Bento";
import { Echo } from "@/components/site/Echo";
import { Guestbook } from "@/components/site/Guestbook";
import { Contact } from "@/components/site/Contact";
import { Footer } from "@/components/site/Footer";

export default function Home() {
  return (
    <main data-testid="home-page">
      <Nav />
      <Hero />
      <Marquee />
      <About />
      <Story />
      <Bento />
      <Echo />
      <Guestbook />
      <Contact />
      <Footer />
    </main>
  );
}
