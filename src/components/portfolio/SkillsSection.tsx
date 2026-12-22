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
import { SkillTank } from './SkillTank';
import { ServicesExplorer } from './ServicesExplorer';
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
        <SectionHeading title="What I work with" className="mb-6 md:mb-8">Pick an area and its tools float up. You can throw them, too.</SectionHeading>
      </div>
      <SkillTank />

      <div className="container-custom pt-20 md:pt-28">
        <SectionHeading as="h3" title="What I can do for you">Eight ways to put me to work.</SectionHeading>
        <ServicesExplorer services={services} getIcon={getServiceIcon} onOpen={setSelectedService} onInquire={handleInquire} />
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
