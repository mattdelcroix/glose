/**
 * middlewares/upload.js : ÉTAPE 1 : réception des fichiers PDF
 * ----------------------------------------------------------------------------
 * multer décode les requêtes multipart/form-data (formulaires avec fichiers).
 *  - memoryStorage : les fichiers restent en mémoire (Buffer). On n'a pas besoin
 *    de conserver le PDF une fois son texte indexé.
 *  - fileFilter : on refuse tout ce qui n'est pas un PDF.
 *  - limits : protège le serveur contre les fichiers énormes.
 */
import multer from 'multer';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const uploadPdfs = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.upload.maxFileSizeMb * 1024 * 1024,
    files: config.upload.maxFiles,
  },
  fileFilter(req, file, cb) {
    // multer décode le nom en latin1 : on le ré-encode en UTF-8 (accents)
    file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const isPdf = file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) return cb(new AppError(`"${file.originalname}" n'est pas un fichier PDF`, 400, 'NOT_PDF'));
    cb(null, true);
  },
}).array('files', config.upload.maxFiles);
