import path from 'path';
import {Request, Response, NextFunction} from 'express';
import {guardianService, DocumentKind} from '../services/guardian.service';
import {applicationService} from '../services/application.service';
import {reportService, parseRange} from '../services/report.service';
import {dashboardService} from '../services/dashboard.service';
import {APPLICATION_STATUSES, ApplicationStatus} from '../models/AdoptionApplication.model';
import {VERIFICATION_STATUSES, VerificationStatus} from '../models/User.model';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

function actor(req: Request) {
  if (!req.staff) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
  return req.staff;
}

const docKind = (v: string): DocumentKind => {
  if (v === 'id' || v === 'income') return v;
  throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Unknown document');
};

function range(req: Request) {
  const r = parseRange(
    typeof req.query.from === 'string' ? req.query.from : undefined,
    typeof req.query.to === 'string' ? req.query.to : undefined
  );
  if (!r) throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'Invalid date range');
  return r;
}

export const shelterController = {
  // ----- guardians (Adoption) -----
  listGuardians: wrap(async (req, res) => {
    const status = VERIFICATION_STATUSES.includes(req.query.status as VerificationStatus)
      ? (req.query.status as VerificationStatus)
      : undefined;
    res.json({guardians: await guardianService.list(status)});
  }),

  guardianDetail: wrap(async (req, res) => {
    res.json(await guardianService.detail(req.params.id));
  }),

  decideGuardian: wrap(async (req, res) => {
    const guardian = await guardianService.decide(req.params.id, req.body.decision, req.body.note, actor(req));
    res.json({guardian});
  }),

  guardianDocument: wrap(async (req, res) => {
    const file = await guardianService.document(req.params.id, docKind(req.params.kind));
    res.setHeader('Cache-Control', 'private, no-store');
    res.type(file.mimeType).send(file.data);
  }),

  // ----- applications (Adoption / Admin) -----
  listApplications: wrap(async (req, res) => {
    const raw = typeof req.query.status === 'string' ? req.query.status.split(',') : [];
    const status = raw.filter(s => APPLICATION_STATUSES.includes(s as ApplicationStatus)) as ApplicationStatus[];
    res.json({applications: await applicationService.list(status.length ? status : undefined)});
  }),

  applicationDetail: wrap(async (req, res) => {
    res.json(await applicationService.detail(req.params.id));
  }),

  stepApplication: wrap(async (req, res) => {
    res.json(await applicationService.step(req.params.id, req.body, actor(req)));
  }),

  decideApplication: wrap(async (req, res) => {
    res.json(await applicationService.decide(req.params.id, req.body.decision, req.body.note, actor(req)));
  }),

  completeApplication: wrap(async (req, res) => {
    res.json(await applicationService.complete(req.params.id, actor(req)));
  }),

  // ----- summary & reports -----
  summary: wrap(async (req, res) => {
    res.json(await reportService.summary(range(req)));
  }),

  dashboard: wrap(async (req, res) => {
    res.json(await dashboardService.get(actor(req)));
  }),

  activity: wrap(async (req, res) => {
    res.json(await dashboardService.activity(actor(req), Number(req.query.limit) || undefined));
  }),

  adoptionsXml: wrap(async (req, res) => {
    const xml = await reportService.adoptionsXml(range(req));
    res.type('application/xml').attachment('neko-adoptions.xml').send(xml);
  }),

  vaccinationsXml: wrap(async (req, res) => {
    const xml = await reportService.vaccinationsXml(range(req));
    res.type('application/xml').attachment('neko-vaccinations.xml').send(xml);
  }),

  schema: wrap(async (req, res) => {
    const name = req.params.name;
    if (name !== 'adoptions' && name !== 'vaccinations') {
      throw new ApiError(404, ErrorCodes.NOT_FOUND, 'Unknown schema');
    }
    res.type('application/xml').sendFile(path.resolve(process.cwd(), 'api', 'xml', `${name}.xsd`));
  })
};
