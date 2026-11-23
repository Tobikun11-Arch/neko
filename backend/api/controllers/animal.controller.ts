import {Request, Response, NextFunction} from 'express';
import {animalService} from '../services/animal.service';
import {createAnimalDto, medicalRecordDto, updateAnimalDto} from '../dtos/animal.dto';
import {ANIMAL_STATUSES, ANIMAL_TYPES, AnimalStatus, AnimalType} from '../models/Animal.model';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {z} from 'zod';
import {discardUploads} from '../middleware/upload';

function actor(req: Request) {
  if (!req.staff) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Not authenticated');
  return {id: req.staff.id, name: req.staff.name};
}

/** Multipart bodies are validated here (after multer has parsed them) */
function parse<T extends z.ZodTypeAny>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (!result.success) {
    const flat = result.error.flatten();
    const message = Object.values(flat.fieldErrors).flat().filter(Boolean)[0] ?? 'Invalid request';
    throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, String(message), flat);
  }
  return result.data;
}

const queryType = (v: unknown) =>
  ANIMAL_TYPES.includes(v as AnimalType) ? (v as AnimalType) : undefined;
const queryStatus = (v: unknown) =>
  ANIMAL_STATUSES.includes(v as AnimalStatus) ? (v as AnimalStatus) : undefined;

const wrap =
  (fn: (req: Request, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(err => {
      discardUploads(req); // a rejected request must not leave its photo on disk
      next(err);
    });

export const animalController = {
  list: wrap(async (req, res) => {
    const animals = await animalService.list({
      status: queryStatus(req.query.status),
      type: queryType(req.query.type),
      q: typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : undefined
    });
    res.json({animals});
  }),

  detail: wrap(async (req, res) => {
    res.json(await animalService.detail(req.params.id));
  }),

  create: wrap(async (req, res) => {
    const data = parse(createAnimalDto, req.body);
    const animal = await animalService.create(data, req.file?.filename ?? null, actor(req));
    res.status(201).json({animal});
  }),

  update: wrap(async (req, res) => {
    const data = parse(updateAnimalDto, req.body);
    const animal = await animalService.update(
      req.params.id,
      data,
      req.file?.filename ?? null,
      actor(req)
    );
    res.json({animal});
  }),

  addMedicalRecord: wrap(async (req, res) => {
    const data = parse(medicalRecordDto, req.body);
    res.status(201).json(await animalService.addMedicalRecord(req.params.id, data, actor(req)));
  }),

  clear: wrap(async (req, res) => {
    res.json(await animalService.clear(req.params.id, actor(req)));
  }),

  unclear: wrap(async (req, res) => {
    res.json(await animalService.unclear(req.params.id, actor(req)));
  }),

  listPublic: wrap(async (req, res) => {
    res.json({animals: await animalService.listPublic({type: queryType(req.query.type)})});
  }),

  publicDetail: wrap(async (req, res) => {
    res.json({animal: await animalService.publicDetail(req.params.id)});
  })
};
