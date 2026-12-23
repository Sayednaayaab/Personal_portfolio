import { useState } from 'react';
import { scrollToId } from '@/lib/smoothScroll';
import {
  Code,
  Server,
  Smartphone,
  Briefcase,
  Layers,
  ShoppingBag,
  Bot,
  Zap,
  Cloud,
} from 'lucide-react';
import { services, ServiceItem } from '@/data/developer';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SkillScanner } from './SkillScanner';
import { ServiceMachine } from './ServiceMachine';
import { ServiceDetailsDialog } from './ServiceDetailsDialog';

export function SkillsSection() {
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);

  const getServiceIcon = (iconName: string) => {
    switch (iconName) {
      case 'code':
        return <Code className="size-5" />;
      case 'shopping':
        return <ShoppingBag className="size-5" />;
      case 'android':
        return <Smartphone className="size-5" />;
      case 'consulting':
        return <Layers className="size-5" />;
      case 'backend':
        return <Server className="size-5" />;
      case 'ai':
        return <Bot className="size-5" />;
      case 'automation':
        return <Zap className="size-5" />;
      case 'deploy':
        return <Cloud className="size-5" />;
      default:
        return <Briefcase className="size-5" />;
    }
  };

  const handleInquire = () => {
    setSelectedService(null);
    setTimeout(() => scrollToId('contact'), 150);
  };

  return (
    <section id="skills" className="section-padding relative overflow-hidden">
      <div className="container-custom">
        <SectionHeading title="What I work with" className="mb-6 md:mb-8">My tools, straight through airport security. Pick a bag to see what is inside.</SectionHeading>
      </div>
      <SkillScanner />

      <div className="container-custom pt-20 md:pt-28">
        <SectionHeading as="h3" title="What I can do for you">Eight ways to put me to work. Press one and it drops.</SectionHeading>
        <ServiceMachine services={services} onOpen={setSelectedService} onInquire={handleInquire} />
      </div>

      {/* Detailed Service Specification Dialog */}
      <ServiceDetailsDialog
        service={selectedService}
        icon={selectedService ? getServiceIcon(selectedService.icon) : null}
        onClose={() => setSelectedService(null)}
        onInquire={handleInquire}
      />
    </section>
  );
}
