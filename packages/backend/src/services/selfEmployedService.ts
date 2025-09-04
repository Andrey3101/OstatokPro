import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

export interface SelfEmployedProfile {
  id: string;
  companyId: string;
  skills: string[];
  experienceYears: number;
  specialization: string[];
  education: string[];
  languages: string[];
  availability: any;
  workingHours: any;
  responseTimeHours: number;
  maxProjects: number;
  hourlyRate: number;
  dailyRate: number;
  projectRate: number;
  paymentMethods: string[];
  portfolio: string[];
  certificates: string[];
  awards: string[];
  rating: number;
  reviewsCount: number;
  aboutMe: string;
  achievements: string[];
  socialLinks: any;
}

export interface SelfEmployedReview {
  id: string;
  selfEmployedId: string;
  reviewerId: string;
  rating: number;
  comment: string;
  projectDescription: string;
  projectType: string;
  projectDurationDays: number;
  projectCost: number;
  qualityRating: number;
  communicationRating: number;
  deadlineRating: number;
  priceRating: number;
}

export interface SelfEmployedProject {
  id: string;
  selfEmployedId: string;
  clientId: string;
  title: string;
  description: string;
  projectType: string;
  status: string;
  startDate: Date;
  endDate: Date;
  deadline: Date;
  budget: number;
  actualCost: number;
  requirements: string[];
  deliverables: string[];
  technologies: string[];
}

export class SelfEmployedService {
  /**
   * Получить профиль самозанятого
   */
  static async getSelfEmployedProfile(companyId: string): Promise<SelfEmployedProfile | null> {
    try {
      const profile = await prisma.selfEmployedProfile.findUnique({
        where: { companyId }
      });

      if (!profile) return null;

      return {
        id: profile.id,
        companyId: profile.companyId,
        skills: profile.skills || [],
        experienceYears: profile.experienceYears || 0,
        specialization: profile.specialization || [],
        education: profile.education || [],
        languages: profile.languages || [],
        availability: profile.availability,
        workingHours: profile.workingHours,
        responseTimeHours: profile.responseTimeHours || 24,
        maxProjects: profile.maxProjects || 5,
        hourlyRate: profile.hourlyRate || 0,
        dailyRate: profile.dailyRate || 0,
        projectRate: profile.projectRate || 0,
        paymentMethods: profile.paymentMethods || [],
        portfolio: profile.portfolio || [],
        certificates: profile.certificates || [],
        awards: profile.awards || [],
        rating: profile.rating || 0,
        reviewsCount: profile.reviewsCount || 0,
        aboutMe: profile.aboutMe || '',
        achievements: profile.achievements || [],
        socialLinks: profile.socialLinks
      };
    } catch (error) {
      logger.error('Error getting self-employed profile:', error);
      return null;
    }
  }

  /**
   * Обновить профиль самозанятого
   */
  static async updateSelfEmployedProfile(
    companyId: string,
    profileData: Partial<SelfEmployedProfile>
  ): Promise<void> {
    try {
      await prisma.selfEmployedProfile.upsert({
        where: { companyId },
        update: {
          skills: profileData.skills,
          experienceYears: profileData.experienceYears,
          specialization: profileData.specialization,
          education: profileData.education,
          languages: profileData.languages,
          availability: profileData.availability,
          workingHours: profileData.workingHours,
          responseTimeHours: profileData.responseTimeHours,
          maxProjects: profileData.maxProjects,
          hourlyRate: profileData.hourlyRate,
          dailyRate: profileData.dailyRate,
          projectRate: profileData.projectRate,
          paymentMethods: profileData.paymentMethods,
          portfolio: profileData.portfolio,
          certificates: profileData.certificates,
          awards: profileData.awards,
          aboutMe: profileData.aboutMe,
          achievements: profileData.achievements,
          socialLinks: profileData.socialLinks,
          updatedAt: new Date()
        },
        create: {
          companyId,
          skills: profileData.skills || [],
          experienceYears: profileData.experienceYears || 0,
          specialization: profileData.specialization || [],
          education: profileData.education || [],
          languages: profileData.languages || [],
          availability: profileData.availability,
          workingHours: profileData.workingHours,
          responseTimeHours: profileData.responseTimeHours || 24,
          maxProjects: profileData.maxProjects || 5,
          hourlyRate: profileData.hourlyRate || 0,
          dailyRate: profileData.dailyRate || 0,
          projectRate: profileData.projectRate || 0,
          paymentMethods: profileData.paymentMethods || [],
          portfolio: profileData.portfolio || [],
          certificates: profileData.certificates || [],
          awards: profileData.awards || [],
          aboutMe: profileData.aboutMe || '',
          achievements: profileData.achievements || [],
          socialLinks: profileData.socialLinks
        }
      });

      logger.info(`Self-employed profile updated for company: ${companyId}`);
    } catch (error) {
      logger.error('Error updating self-employed profile:', error);
      throw new Error('Не удалось обновить профиль самозанятого');
    }
  }

  /**
   * Получить отзывы о самозанятом
   */
  static async getSelfEmployedReviews(selfEmployedId: string): Promise<SelfEmployedReview[]> {
    try {
      const reviews = await prisma.selfEmployedReview.findMany({
        where: { selfEmployedId },
        orderBy: { createdAt: 'desc' }
      });

      return reviews.map((review: any) => ({
        id: review.id,
        selfEmployedId: review.selfEmployedId,
        reviewerId: review.reviewerId,
        rating: review.rating,
        comment: review.comment || '',
        projectDescription: review.projectDescription || '',
        projectType: review.projectType || '',
        projectDurationDays: review.projectDurationDays || 0,
        projectCost: review.projectCost || 0,
        qualityRating: review.qualityRating || 0,
        communicationRating: review.communicationRating || 0,
        deadlineRating: review.deadlineRating || 0,
        priceRating: review.priceRating || 0
      }));
    } catch (error) {
      logger.error('Error getting self-employed reviews:', error);
      return [];
    }
  }

  /**
   * Добавить отзыв о самозанятом
   */
  static async addSelfEmployedReview(
    selfEmployedId: string,
    reviewerId: string,
    reviewData: Omit<SelfEmployedReview, 'id' | 'selfEmployedId' | 'reviewerId'>
  ): Promise<string> {
    try {
      const review = await prisma.selfEmployedReview.create({
        data: {
          selfEmployedId,
          reviewerId,
          rating: reviewData.rating,
          comment: reviewData.comment,
          projectDescription: reviewData.projectDescription,
          projectType: reviewData.projectType,
          projectDurationDays: reviewData.projectDurationDays,
          projectCost: reviewData.projectCost,
          qualityRating: reviewData.qualityRating,
          communicationRating: reviewData.communicationRating,
          deadlineRating: reviewData.deadlineRating,
          priceRating: reviewData.priceRating
        }
      });

      // Обновляем рейтинг самозанятого
      await this.updateSelfEmployedRating(selfEmployedId);

      logger.info(`Review added for self-employed: ${selfEmployedId}`);
      return review.id;
    } catch (error) {
      logger.error('Error adding self-employed review:', error);
      throw new Error('Не удалось добавить отзыв');
    }
  }

  /**
   * Получить проекты самозанятого
   */
  static async getSelfEmployedProjects(selfEmployedId: string): Promise<SelfEmployedProject[]> {
    try {
      const projects = await prisma.selfEmployedProject.findMany({
        where: { selfEmployedId },
        orderBy: { createdAt: 'desc' }
      });

      return projects.map((project: any) => ({
        id: project.id,
        selfEmployedId: project.selfEmployedId,
        clientId: project.clientId,
        title: project.title,
        description: project.description || '',
        projectType: project.projectType || '',
        status: project.status,
        startDate: project.startDate || new Date(),
        endDate: project.endDate || new Date(),
        deadline: project.deadline || new Date(),
        budget: project.budget || 0,
        actualCost: project.actualCost || 0,
        requirements: project.requirements || [],
        deliverables: project.deliverables || [],
        technologies: project.technologies || []
      }));
    } catch (error) {
      logger.error('Error getting self-employed projects:', error);
      return [];
    }
  }

  /**
   * Создать новый проект для самозанятого
   */
  static async createSelfEmployedProject(
    selfEmployedId: string,
    clientId: string,
    projectData: Omit<SelfEmployedProject, 'id' | 'selfEmployedId' | 'clientId'>
  ): Promise<string> {
    try {
      const project = await prisma.selfEmployedProject.create({
        data: {
          selfEmployedId,
          clientId,
          title: projectData.title,
          description: projectData.description,
          projectType: projectData.projectType,
          status: projectData.status,
          startDate: projectData.startDate,
          endDate: projectData.endDate,
          deadline: projectData.deadline,
          budget: projectData.budget,
          actualCost: projectData.actualCost,
          requirements: projectData.requirements,
          deliverables: projectData.deliverables,
          technologies: projectData.technologies
        }
      });

      logger.info(`Project created for self-employed: ${selfEmployedId}`);
      return project.id;
    } catch (error) {
      logger.error('Error creating self-employed project:', error);
      throw new Error('Не удалось создать проект');
    }
  }

  /**
   * Обновить проект самозанятого
   */
  static async updateSelfEmployedProject(
    projectId: string,
    updateData: Partial<SelfEmployedProject>
  ): Promise<void> {
    try {
      await prisma.selfEmployedProject.update({
        where: { id: projectId },
        data: {
          title: updateData.title,
          description: updateData.description,
          projectType: updateData.projectType,
          status: updateData.status,
          startDate: updateData.startDate,
          endDate: updateData.endDate,
          deadline: updateData.deadline,
          budget: updateData.budget,
          actualCost: updateData.actualCost,
          requirements: updateData.requirements,
          deliverables: updateData.deliverables,
          technologies: updateData.technologies,
          updatedAt: new Date()
        }
      });

      logger.info(`Project updated: ${projectId}`);
    } catch (error) {
      logger.error('Error updating self-employed project:', error);
      throw new Error('Не удалось обновить проект');
    }
  }

  /**
   * Поиск самозанятых по критериям
   */
  static async searchSelfEmployed(searchParams: {
    skills?: string[];
    specialization?: string[];
    minRating?: number;
    maxHourlyRate?: number;
    availability?: any;
    location?: string;
  }): Promise<Array<{
    companyId: string;
    companyName: string;
    skills: string[];
    specialization: string[];
    rating: number;
    hourlyRate: number;
    experienceYears: number;
    portfolio: string[];
  }>> {
    try {
      const whereClause: any = {
        company: {
          is_self_employed: true,
          status: 'active'
        }
      };

      if (searchParams.skills && searchParams.skills.length > 0) {
        whereClause.skills = {
          hasSome: searchParams.skills
        };
      }

      if (searchParams.specialization && searchParams.specialization.length > 0) {
        whereClause.specialization = {
          hasSome: searchParams.specialization
        };
      }

      if (searchParams.minRating) {
        whereClause.rating = {
          gte: searchParams.minRating
        };
      }

      if (searchParams.maxHourlyRate) {
        whereClause.hourlyRate = {
          lte: searchParams.maxHourlyRate
        };
      }

      const profiles = await prisma.selfEmployedProfile.findMany({
        where: whereClause,
        include: {
          company: {
            select: {
              name: true,
              status: true
            }
          }
        },
        orderBy: { rating: 'desc' }
      });

      return profiles.map((profile: any) => ({
        companyId: profile.companyId,
        companyName: profile.company.name,
        skills: profile.skills || [],
        specialization: profile.specialization || [],
        rating: profile.rating || 0,
        hourlyRate: profile.hourlyRate || 0,
        experienceYears: profile.experienceYears || 0,
        portfolio: profile.portfolio || []
      }));
    } catch (error) {
      logger.error('Error searching self-employed:', error);
      return [];
    }
  }

  /**
   * Получить статистику самозанятых
   */
  static async getSelfEmployedStats(): Promise<{
    totalCount: number;
    verifiedCount: number;
    pendingCount: number;
    averageRating: number;
    totalReviews: number;
    topSkills: string[];
    averageHourlyRate: number;
  }> {
    try {
      // Используем функцию БД для получения базовой статистики
      const result = await prisma.$queryRaw<[{
        total_count: bigint;
        verified_count: bigint;
        pending_count: bigint;
        average_rating: number;
        total_reviews: bigint;
      }]>`
        SELECT * FROM get_self_employed_stats()
      `;

      const stats = result[0];

      // Получаем топ навыков
      const topSkills = await prisma.selfEmployedProfile.findMany({
        select: { skills: true },
        where: {
          company: {
            is_self_employed: true,
            status: 'active'
          }
        }
      });

      const allSkills = topSkills
        .flatMap((profile: any) => profile.skills || [])
        .filter((skill: string) => skill);

      const skillCounts = allSkills.reduce((acc: Record<string, number>, skill: string) => {
        acc[skill] = (acc[skill] || 0) + 1;
        return acc;
      }, {});

      const topSkillsList = (Object.entries(skillCounts) as Array<[string, number]>)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([skill]) => skill);

      // Получаем среднюю почасовую ставку
      const averageHourlyRate = await prisma.selfEmployedProfile.aggregate({
        where: {
          company: {
            is_self_employed: true,
            status: 'active'
          },
          hourlyRate: {
            gt: 0
          }
        },
        _avg: {
          hourlyRate: true
        }
      });

      return {
        totalCount: Number(stats.total_count),
        verifiedCount: Number(stats.verified_count),
        pendingCount: Number(stats.pending_count),
        averageRating: stats.average_rating || 0,
        totalReviews: Number(stats.total_reviews),
        topSkills: topSkillsList,
        averageHourlyRate: averageHourlyRate._avg.hourlyRate || 0
      };
    } catch (error) {
      logger.error('Error getting self-employed stats:', error);
      return {
        totalCount: 0,
        verifiedCount: 0,
        pendingCount: 0,
        averageRating: 0,
        totalReviews: 0,
        topSkills: [],
        averageHourlyRate: 0
      };
    }
  }

  /**
   * Обновить рейтинг самозанятого на основе отзывов
   */
  private static async updateSelfEmployedRating(selfEmployedId: string): Promise<void> {
    try {
      const reviews = await prisma.selfEmployedReview.findMany({
        where: { selfEmployedId },
        select: { rating: true }
      });

      if (reviews.length === 0) return;

      const averageRating = reviews.reduce((sum: number, review: { rating: number }) => sum + review.rating, 0) / reviews.length;

      await prisma.selfEmployedProfile.update({
        where: { companyId: selfEmployedId },
        data: {
          rating: Math.round(averageRating * 100) / 100,
          reviewsCount: reviews.length
        }
      });

      logger.info(`Rating updated for self-employed: ${selfEmployedId}, new rating: ${averageRating}`);
    } catch (error) {
      logger.error('Error updating self-employed rating:', error);
    }
  }

  /**
   * Верифицировать самозанятого
   */
  static async verifySelfEmployed(
    companyId: string,
    verificationStatus: 'verified' | 'rejected' | 'suspended',
    _reason?: string
  ): Promise<void> {
    try {
      await prisma.company.update({
        where: { id: companyId },
        data: {
          self_employed_verification_status: verificationStatus
        }
      });

      logger.info(`Self-employed verification status updated: ${companyId} -> ${verificationStatus}`);
    } catch (error) {
      logger.error('Error updating self-employed verification status:', error);
      throw new Error('Не удалось обновить статус верификации');
    }
  }

  /**
   * Получить рекомендации для самозанятого
   */
  static async getSelfEmployedRecommendations(companyId: string): Promise<{
    skillImprovements: string[];
    marketOpportunities: string[];
    pricingSuggestions: string[];
    portfolioTips: string[];
  }> {
    try {
      const profile = await this.getSelfEmployedProfile(companyId);
      if (!profile) {
        throw new Error('Профиль самозанятого не найден');
      }

      const stats = await this.getSelfEmployedStats();

      // Анализ навыков
      const skillImprovements = stats.topSkills.filter(skill => 
        !profile.skills.includes(skill)
      ).slice(0, 3);

      // Рыночные возможности
      const marketOpportunities = stats.topSkills.filter(skill => 
        profile.skills.includes(skill)
      ).slice(0, 3);

      // Рекомендации по ценообразованию
      const pricingSuggestions = [];
      if (profile.hourlyRate < stats.averageHourlyRate * 0.8) {
        pricingSuggestions.push('Рассмотрите возможность повышения почасовой ставки');
      } else if (profile.hourlyRate > stats.averageHourlyRate * 1.2) {
        pricingSuggestions.push('Ваша ставка выше рыночной, убедитесь в обоснованности');
      }

      // Советы по портфолио
      const portfolioTips = [];
      if (profile.portfolio.length < 5) {
        portfolioTips.push('Добавьте больше работ в портфолио для привлечения клиентов');
      }
      if (profile.certificates.length === 0) {
        portfolioTips.push('Получение сертификатов повысит доверие клиентов');
      }

      return {
        skillImprovements,
        marketOpportunities,
        pricingSuggestions,
        portfolioTips
      };
    } catch (error) {
      logger.error('Error getting self-employed recommendations:', error);
      return {
        skillImprovements: [],
        marketOpportunities: [],
        pricingSuggestions: [],
        portfolioTips: []
      };
    }
  }
}

export default SelfEmployedService; 