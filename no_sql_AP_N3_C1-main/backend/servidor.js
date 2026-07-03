// Importamos las librerías instaladas
const express = require('express'); // Express permite generar la aplicación backend
const cors = require('cors'); // Cors permite que el servidor reciba solicitudes externas
const mongoose = require('mongoose'); // ORM que permite trabajar con objetos y DBs
const bcrypt = require('bcrypt');

// Iniciar la aplicación express
const aplicacion = express();
const puerto = 3000;

// Instanciar las clases necesarias en nuestra aplicación
aplicacion.use(cors());
aplicacion.use(express.json());

// Crear la conexión a DB
mongoose.connect('mongodb://localhost:27017/AP_N3_C1')
    .then(() => console.log('Conexión Exitosa!'))
    .catch((excepcion) => console.log('No ha sido posible conectarse por el siguiente error: ', excepcion));

const port = process.env.port || 3000;
aplicacion.listen(puerto, () => console.log(`Corriendo en el puerto ${port}`))

const comuna = new mongoose.Schema({
    codigo: String,
    nombre: String,
    region: String
});
// Crear un OBJETO en base al MODELO comuna
const Comuna = mongoose.model('Comuna', comuna, 'comunas');

const direccion = new mongoose.Schema({
    comuna: String,
    calle: String,
    numero: String,
    departamento: String
});

// Crear el MODELO de datos USUARIO
const usuario = new mongoose.Schema({
    nombre: {
        type: String,
        required: true
    },
    correo: {
        type: String,
        required: true,
        match: /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/
    },
    rut: {
        type: String,
        required: true
    },
    telefono: String,
    fechaNacimiento: {
        type: Date,
        validate: {
            validator: function(v) {
                return v <= new Date();
            },
            message: 'La fecha de nacimiento debe ser anterior a la fecha actual'
        }
    },
    nacionalidad: {
        type: String,
        required: true,
        match: /^[A-Z]{2}$/
    },
    genero: {
        type: String,
        enum: ['M', 'F', 'O']
    },
    direccion: {
        type: {
            comuna: String,
            calle: String,
            numero: String,
            departamento: String
        },
        required: true
    },
    contrasena: {
        type: String,
        required: true
    },
    fechaRegistro: {
        type: Date,
        default: Date.now
    },
    activo: {
        type: Boolean,
        default: true
    }
});
// Crear un OBJETO en base al MODELO usuario
const Usuario = mongoose.model('Usuario', usuario, 'usuarios');

const pais = new mongoose.Schema({
    nombre: String,
    iso2: String,
    iso3: String,
    codigoPais: String,
    nacionalidad: String
});
// Crear un OBJETO en base al MODELO pais
const Pais = mongoose.model('Pais', pais, 'paises');

// Crear el MODELO de datos VIAJE
const viaje = new mongoose.Schema({
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },
    destino: {
        type: String,
        required: true
    },
    pais: {
        type: String,
        required: true
    },
    fechaInicio: {
        type: Date,
        required: true
    },
    fechaFin: {
        type: Date,
        required: true,
        validate: {
            validator: function(v) {
                return v > this.fechaInicio;
            },
            message: 'La fecha de fin debe ser posterior a la fecha de inicio'
        }
    },
    presupuesto: {
        type: Number,
        min: 0
    },
    motivo: String,
    transporte: String,
    hospedaje: String,
    estado: {
        type: String,
        enum: ['Planificado', 'En Progreso', 'Completado', 'Cancelado'],
        default: 'Planificado'
    },
    fechaCreacion: {
        type: Date,
        default: Date.now
    }
});
// Crear un OBJETO en base al MODELO viaje
const Viaje = mongoose.model('Viaje', viaje, 'viajes');

// Crear el método para CREAR usuario en DB
aplicacion.post('/guardarUsuario', async (request, response) => {
    try {
        const { nombre, correo, rut, telefono, contrasena, fechaNacimiento, genero, nacionalidad, direccion } = request.body;

        const saltRounds = 10;
        const contrasenaEncriptada = await bcrypt.hash(contrasena, saltRounds);

        const jsonDireccion = typeof direccion === 'string' ? JSON.parse(direccion) : direccion;

        const nuevoUsuario = new Usuario({ 
            nombre, 
            correo, 
            rut, 
            telefono, 
            contrasena: contrasenaEncriptada, 
            fechaNacimiento, 
            genero, 
            nacionalidad, 
            direccion: jsonDireccion,
            fechaRegistro: new Date(),
            activo: true
        });

        await nuevoUsuario.save();
        response.status(200).json({ mensaje: 'Datos almacenados correctamente.' });
    } catch (excepcion) {
        response.status(500).json({ mensaje: 'No se han podido almacenar los datos: ', excepcion });
    }
});

// Crear método para obtener usuarios desde la DB
aplicacion.get('/usuarios', async (request, response) => {
    try {
        const usuarios = await Usuario.aggregate([
            {
                $match: { activo: true }
            },
            {
                $lookup: {
                    from: 'paises',
                    localField: 'nacionalidad',
                    foreignField: 'iso2',
                    as: 'paisOrigen'
                }
            }
        ]);

        if (!usuarios || usuarios.length === 0) {
            return response.status(404).json({ mensaje: 'No se encontraron usuarios registrados.' });
        }

        response.status(200).json(usuarios);
    } catch (error) {
        response.status(500).json({ mensaje: 'No ha sido posible obtener los datos: ', error })
    }
});

aplicacion.get('/paises', async (request, response) => {
    try {
        const paises = await Pais.find().exec();
        if (!paises || paises.length === 0) {
            return response.status(404).json({ mensaje: 'No se encontraron países registrados.' });
        }

        response.status(200).json(paises);
    } catch (error) {
        response.status(500).json({ mensaje: 'No ha sido posible obtener los datos: ', error })
    }
});

aplicacion.get('/comunas', async (request, response) => {
    try {
        const comunas = await Comuna.find().exec();
        if (!comunas || comunas.length === 0) {
            return response.status(404).json({ mensaje: 'No se encontraron comunas registradas.' });
        }

        response.status(200).json(comunas);
    } catch (error) {
        response.status(500).json({ mensaje: 'No ha sido posible obtener los datos: ', error })
    }
});

// ==================== RUTAS PARA VIAJES ====================

// Crear el método para guardar un viaje en DB
aplicacion.post('/guardarViaje', async (request, response) => {
    try {
        const { usuario, destino, pais, fechaInicio, fechaFin, presupuesto, motivo, transporte, hospedaje, estado } = request.body;

        const nuevoViaje = new Viaje({
            usuario,
            destino,
            pais,
            fechaInicio,
            fechaFin,
            presupuesto,
            motivo,
            transporte,
            hospedaje,
            estado: estado || 'Planificado',
            fechaCreacion: new Date()
        });

        await nuevoViaje.save();
        response.status(200).json({ mensaje: 'Viaje guardado correctamente.', viaje: nuevoViaje });
    } catch (excepcion) {
        response.status(500).json({ mensaje: 'No se ha podido guardar el viaje: ', excepcion });
    }
});

// Método para obtener viajes desde la DB con información del usuario
aplicacion.get('/viajes', async (request, response) => {
    try {
        const viajes = await Viaje.aggregate([
            {
                $lookup: {
                    from: 'usuarios',
                    localField: 'usuario',
                    foreignField: '_id',
                    as: 'usuarioInfo'
                }
            },
            {
                $unwind: '$usuarioInfo'
            },
            {
                $project: {
                    _id: 1,
                    destino: 1,
                    pais: 1,
                    fechaInicio: 1,
                    fechaFin: 1,
                    presupuesto: 1,
                    motivo: 1,
                    transporte: 1,
                    hospedaje: 1,
                    estado: 1,
                    fechaCreacion: 1,
                    'usuarioInfo.nombre': 1,
                    'usuarioInfo.rut': 1,
                    'usuarioInfo.correo': 1,
                    'usuarioInfo.telefono': 1
                }
            }
        ]);

        if (!viajes || viajes.length === 0) {
            return response.status(404).json({ mensaje: 'No se encontraron viajes registrados.' });
        }

        response.status(200).json(viajes);
    } catch (error) {
        response.status(500).json({ mensaje: 'No ha sido posible obtener los viajes: ', error })
    }
});

// Método para obtener un viaje específico
aplicacion.get('/viajes/:id', async (request, response) => {
    try {
        const viaje = await Viaje.findById(request.params.id).populate('usuario');
        if (!viaje) {
            return response.status(404).json({ mensaje: 'No se encontró el viaje.' });
        }
        response.status(200).json(viaje);
    } catch (error) {
        response.status(500).json({ mensaje: 'No ha sido posible obtener el viaje: ', error })
    }
});

// Método para obtener viajes de un usuario específico
aplicacion.get('/viajes/usuario/:usuarioId', async (request, response) => {
    try {
        const viajes = await Viaje.find({ usuario: request.params.usuarioId }).populate('usuario');
        if (!viajes || viajes.length === 0) {
            return response.status(404).json({ mensaje: 'No se encontraron viajes para este usuario.' });
        }
        response.status(200).json(viajes);
    } catch (error) {
        response.status(500).json({ mensaje: 'No ha sido posible obtener los viajes del usuario: ', error })
    }
});