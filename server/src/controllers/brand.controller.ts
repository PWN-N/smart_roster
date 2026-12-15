
import { Request, Response } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import {
  createBrandSchema,
  updateBrandSchema,
} from "../validators/brand.validator.js";

// CREATE BRAND
export const createBrand = async (req: Request, res: Response) => {
  const validation = createBrandSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.flatten(),
    });
  }

  try {
    const brand = await prisma.brand.create({
      data: validation.data,
    });

    return res.status(201).json({
      success: true,
      message: "Brand created successfully",
      data: brand,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Brand code already exists",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to create brand",
    });
  }
};

// GET ALL BRANDS
export const getBrands = async (_req: Request, res: Response) => {
  try {
    const brands = await prisma.brand.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            assignments: true,
            operatingCalendars: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      count: brands.length,
      data: brands,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch brands",
    });
  }
};

// GET BRAND BY ID
export const getBrandById = async (req: Request, res: Response) => {
  try {
    const brand = await prisma.brand.findUnique({
      where: { id: String(req.params.id) },
      include: {
        assignments: {
          include: {
            employee: true,
            process: true,
          },
        },
        operatingCalendars: true,
      },
    });

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: brand,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch brand",
    });
  }
};

// UPDATE BRAND
export const updateBrand = async (req: Request, res: Response) => {
  const validation = updateBrandSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.flatten(),
    });
  }

  try {
    const brand = await prisma.brand.update({
      where: { id: String(req.params.id) },
      data: validation.data,
    });

    return res.status(200).json({
      success: true,
      message: "Brand updated successfully",
      data: brand,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Brand code already exists",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to update brand",
    });
  }
};

// SOFT DELETE BRAND
export const deleteBrand = async (req: Request, res: Response) => {
  try {
    const brand = await prisma.brand.update({
      where: { id: String(req.params.id) },
      data: { isActive: false },
    });

    return res.status(200).json({
      success: true,
      message: "Brand deactivated successfully",
      data: brand,
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Failed to deactivate brand",
    });
  }
};
